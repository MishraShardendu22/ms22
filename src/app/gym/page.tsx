import { ExternalLink } from "lucide-react";
import {
  formatShortDate,
  formatTonnes,
  LiftChart,
  NutritionChart,
  TrainingCalendar,
  WeeklyVolumeChart,
  WeightChart,
} from "@/component/Gym";
import { EmptyState } from "@/component/Section";
import {
  GYM_REPO_URL,
  type GymData,
  getGymData,
  type PersonalRecord,
  type SplitDay,
} from "@/lib/gym";

export const revalidate = 300;

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "6 training days a week, Wednesday rest, 1 working set per exercise." */
function splitNote(data: GymData): string {
  const rest = data.split.filter((d) => d.rest).map((d) => capitalize(d.day));
  const parts = [
    `${data.split.length - rest.length} training days a week`,
    rest.length ? `${rest.join(" and ")} rest` : "no rest day",
  ];
  const sets = data.site.sets_per_exercise;
  if (sets)
    parts.push(`${sets} working set${sets === 1 ? "" : "s"} per exercise`);
  return `${parts.join(", ")}.`;
}

function dayText(d: SplitDay): string {
  if (d.rest) return "No gym.";
  const extras = [
    d.dailyBlock ? "daily block" : "",
    d.neck ? "neck isometrics" : "",
  ].filter(Boolean);
  return [...d.exercises, ...extras].join(", ");
}

function todayInKolkata(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#161311] border border-[#2f2923] rounded-2xl px-4 py-3">
      <p className="font-mono text-[11px] uppercase tracking-wider text-[#8e8374]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-[#f3ebdd]">{value}</p>
    </div>
  );
}

function RecordRow({
  record: r,
  retired = false,
}: {
  record: PersonalRecord;
  retired?: boolean;
}) {
  return (
    <tr className="border-t border-[#2f2923]">
      <td className={`py-1.5 ${retired ? "text-[#8e8374]" : "text-[#f3ebdd]"}`}>
        {r.exercise}
      </td>
      <td
        className={`py-1.5 text-right font-mono text-xs ${retired ? "text-[#8e8374]" : "text-[#d9a55b]"}`}
      >
        {r.unit === "bodyweight"
          ? `${r.reps} reps`
          : `${r.load} ${r.unit === "kg" ? "kg" : r.unit} × ${r.reps}`}
      </td>
      <td className="py-1.5 text-right font-mono text-xs text-[#8e8374]">
        {r.date ? formatShortDate(r.date) : "–"}
      </td>
    </tr>
  );
}

function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-3 flex flex-col gap-0.5">
      <h2 className="text-lg font-semibold text-[#f3ebdd]">{title}</h2>
      {note && <p className="text-xs text-[#8e8374]">{note}</p>}
    </div>
  );
}

export default async function GymPage() {
  const data = await getGymData();
  const today = todayInKolkata();

  return (
    <main className="flex-1 min-h-screen bg-transparent relative">
      <div className="container mx-auto px-4 py-6 relative z-10 max-w-7xl space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d9a55b]">
              Training log
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-[#f3ebdd]">
              Gym Progress
            </h1>
            <p className="mt-1 text-sm text-[#8e8374]">
              {data?.site.tagline ? `${data.site.tagline} ` : ""}Pulled live
              from my training repository.
            </p>
          </div>
          <a
            href={GYM_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#2f2923] px-3 py-1.5 font-mono text-xs text-[#8e8374] hover:text-[#f3ebdd] hover:border-[#d9a55b]/50 transition-colors"
          >
            Source data{" "}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </header>

        {!data ? (
          <EmptyState
            title="Training data unavailable"
            description="The training log could not be loaded right now. Try again shortly."
            theme="violet"
          />
        ) : (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatTile
                label="Sessions logged"
                value={String(data.sessionCount)}
              />
              <StatTile
                label="Sets logged"
                value={String(data.workingSetCount)}
              />
              <StatTile
                label="Total load lifted"
                value={formatTonnes(data.totalVolume)}
              />
              <StatTile
                label="Latest session"
                value={data.lastDate ? formatShortDate(data.lastDate) : "–"}
              />
            </section>

            <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
              <SectionTitle
                title="Training calendar"
                note={`Every day since ${formatShortDate(data.firstDate)}. Hover a day for its set count.`}
              />
              <TrainingCalendar
                setsPerDay={data.setsPerDay}
                firstDate={data.firstDate}
                today={today}
              />
            </section>

            {data.weights.length > 0 && (
              <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
                <SectionTitle
                  title="Body weight"
                  note="Day by day, from my nutrition log. Hover a point for the exact weight."
                />
                <WeightChart points={data.weights} />
              </section>
            )}

            {data.nutrition && (
              <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
                <SectionTitle
                  title="Calories and protein"
                  note="Each day as a percentage of my target. Hover a day for the exact numbers."
                />
                <NutritionChart nutrition={data.nutrition} />
              </section>
            )}

            <section>
              <SectionTitle
                title="Lift progression"
                note="Heaviest working load per session. Hover a point for load × reps. Percent is first session to latest."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {data.series.map((s) => (
                  <LiftChart key={s.name} series={s} />
                ))}
              </div>
            </section>

            {data.retiredSeries.length > 0 && (
              <section>
                <SectionTitle
                  title="Don't do these any more"
                  note="Exercises I dropped from my plan. The graphs stay as they were on the last day I did them."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {data.retiredSeries.map((s) => (
                    <LiftChart key={s.name} series={s} retired />
                  ))}
                </div>
              </section>
            )}

            <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
              <SectionTitle
                title="Weekly volume"
                note="Logged load × reps per week (weeks start Sunday). Bodyweight work is not included."
              />
              <WeeklyVolumeChart weeks={data.weekly} />
              <details className="mt-3">
                <summary className="cursor-pointer font-mono text-xs text-[#8e8374] hover:text-[#f3ebdd]">
                  Show as table
                </summary>
                <table className="mt-2 w-full text-left text-xs">
                  <thead className="text-[#8e8374] font-mono">
                    <tr>
                      <th className="py-1 font-normal">Week of</th>
                      <th className="py-1 font-normal text-right">Sets</th>
                      <th className="py-1 font-normal text-right">Volume</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#f3ebdd]">
                    {data.weekly.map((w) => (
                      <tr
                        key={w.weekStart}
                        className="border-t border-[#2f2923]"
                      >
                        <td className="py-1">{w.weekStart}</td>
                        <td className="py-1 text-right">{w.sets}</td>
                        <td className="py-1 text-right">
                          {formatTonnes(w.volume)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
                <SectionTitle
                  title="Personal records"
                  note={data.site.pr_rule}
                />
                <table className="w-full text-left text-sm">
                  <thead className="font-mono text-[11px] uppercase text-[#8e8374]">
                    <tr>
                      <th className="py-1.5 font-normal">Exercise</th>
                      <th className="py-1.5 font-normal text-right">Best</th>
                      <th className="py-1.5 font-normal text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.map((r) => (
                      <RecordRow key={r.exercise} record={r} />
                    ))}
                  </tbody>
                  {data.retiredRecords.length > 0 && (
                    <tbody>
                      <tr className="border-t border-[#2f2923]">
                        <th
                          colSpan={3}
                          scope="colgroup"
                          className="pt-5 pb-1.5 font-mono text-[11px] font-normal uppercase text-[#8e8374]"
                        >
                          Don&apos;t do these any more
                        </th>
                      </tr>
                      {data.retiredRecords.map((r) => (
                        <RecordRow key={r.exercise} record={r} retired />
                      ))}
                    </tbody>
                  )}
                </table>
              </div>

              <div className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
                <SectionTitle title="Current split" note={splitNote(data)} />
                <ul className="space-y-2">
                  {data.split.map((d) => {
                    const isToday =
                      WEEKDAYS[new Date(`${today}T00:00:00Z`).getUTCDay()] ===
                      d.day;
                    return (
                      <li
                        key={d.day}
                        className={`rounded-lg border px-3 py-2 text-sm ${
                          isToday
                            ? "border-[#d9a55b]/50 bg-[#1e1a16]"
                            : "border-[#2f2923]"
                        } ${d.rest ? "border-dashed" : ""}`}
                      >
                        <span className="font-mono text-xs uppercase text-[#d9a55b]">
                          {d.day.slice(0, 3)}
                          {d.name ? ` · ${d.name}` : ""}
                          {isToday ? " · today" : ""}
                        </span>
                        <p className="mt-0.5 text-[#f3ebdd]">{dayText(d)}</p>
                      </li>
                    );
                  })}
                  {data.dailyBlock.length > 0 && (
                    <li className="rounded-lg border border-dashed border-[#2f2923] px-3 py-2 text-sm">
                      <span className="font-mono text-xs uppercase text-[#d9a55b]">
                        Daily block · every training day
                      </span>
                      <p className="mt-0.5 text-[#f3ebdd]">
                        {data.dailyBlock.join(", ")}
                      </p>
                    </li>
                  )}
                </ul>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
