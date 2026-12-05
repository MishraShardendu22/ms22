import { trainingStats } from "@/lib/gym";
import { formatShortDate } from "./format";

const CELL = 15;
const GAP = 4;
const STEP = CELL + GAP;
const LEFT = 26;
const TOP = 16;
/** Show at least ~4.5 months so the grid has a stable shape from day one. */
const MIN_WEEKS = 20;
const MAX_WEEKS = 53;

const DAY_LABELS = [
  { key: "sun", label: "" },
  { key: "mon", label: "Mon" },
  { key: "tue", label: "" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "" },
];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Single-hue sequential ramp on the dark surface (empty → full accent). */
const LEVELS = [
  { max: 0, fill: "#1e1a16", label: "Rest" },
  { max: 6, fill: "rgba(217,165,91,0.28)", label: "1–6 sets" },
  { max: 12, fill: "rgba(217,165,91,0.5)", label: "7–12 sets" },
  { max: 18, fill: "rgba(217,165,91,0.75)", label: "13–18 sets" },
  { max: Number.POSITIVE_INFINITY, fill: "#d9a55b", label: "19+ sets" },
];

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function weekStart(date: string): string {
  return addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
}

function levelFor(sets: number) {
  return LEVELS.find((l) => sets <= l.max) ?? LEVELS[LEVELS.length - 1];
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-[#2f2923] py-2.5 first:border-t-0 first:pt-0">
      <span className="text-xs text-[#8e8374]">{label}</span>
      <span className="text-right">
        <span className="text-lg font-semibold text-[#f3ebdd]">{value}</span>
        {hint && (
          <span className="ml-1 font-mono text-[11px] text-[#8e8374]">
            {hint}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * GitHub-style consistency grid (one column per week, Sunday on top) beside
 * streak and frequency numbers. Days before tracking began are drawn as
 * outlines so the empty space isn't read as missed training.
 */
export function TrainingCalendar({
  setsPerDay,
  firstDate,
  today,
}: {
  setsPerDay: Record<string, number>;
  firstDate: string;
  today: string;
}) {
  const lastWeek = weekStart(today);
  const trackedWeeks =
    Math.round(
      (Date.parse(lastWeek) - Date.parse(weekStart(firstDate))) /
        (7 * 86_400_000),
    ) + 1;
  const weekCount = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, trackedWeeks));
  const weeks = Array.from({ length: weekCount }, (_, i) =>
    addDays(lastWeek, -7 * (weekCount - 1 - i)),
  );

  const width = LEFT + weekCount * STEP;
  const height = TOP + 7 * STEP;
  const stats = trainingStats(setsPerDay, firstDate, today);

  // Month label above the first column whose week contains the 1st of a month
  const monthLabels = weeks.flatMap((w, i) => {
    const firstOfMonth = Array.from({ length: 7 }, (_, d) =>
      addDays(w, d),
    ).find((d) => d.endsWith("-01"));
    const label = firstOfMonth ?? (i === 0 ? w : null);
    if (!label) return [];
    return [
      { x: LEFT + i * STEP, text: MONTHS[Number(label.slice(5, 7)) - 1] },
    ];
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-6 items-start">
      <div className="min-w-0">
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[520px]"
            role="img"
            aria-label={`Training calendar: ${stats.daysTrained} days trained since ${firstDate}`}
          >
            {monthLabels.map((m) => (
              <text
                key={`${m.x}-${m.text}`}
                x={m.x}
                y={10}
                fontSize={8}
                className="fill-[#8e8374] font-mono"
              >
                {m.text}
              </text>
            ))}
            {DAY_LABELS.map((d, i) => (
              <text
                key={d.key}
                x={0}
                y={TOP + i * STEP + CELL - 4}
                fontSize={7}
                className="fill-[#8e8374] font-mono"
              >
                {d.label}
              </text>
            ))}
            {weeks.map((w, wi) =>
              Array.from({ length: 7 }, (_, di) => {
                const day = addDays(w, di);
                if (day > today) return null;
                const x = LEFT + wi * STEP;
                const y = TOP + di * STEP;
                if (day < firstDate) {
                  // Before tracking: a faint dot keeps the grid shape without reading as missed days
                  return (
                    <circle
                      key={day}
                      cx={x + CELL / 2}
                      cy={y + CELL / 2}
                      r={1.5}
                      fill="#2f2923"
                    >
                      <title>{`${formatShortDate(day)}: before tracking started`}</title>
                    </circle>
                  );
                }
                const sets = setsPerDay[day] ?? 0;
                const isToday = day === today;
                return (
                  <rect
                    key={day}
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={3}
                    fill={levelFor(sets).fill}
                    stroke={isToday ? "#f3ebdd" : "none"}
                    strokeWidth={isToday ? 1.5 : 0}
                  >
                    <title>
                      {`${formatShortDate(day)}${isToday ? " (today)" : ""}: ${
                        sets > 0 ? `${sets} sets logged` : "nothing logged"
                      }`}
                    </title>
                  </rect>
                );
              }),
            )}
          </svg>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 font-mono text-[11px] text-[#8e8374]">
          {LEVELS.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-[3px]"
                style={{ background: l.fill }}
                aria-hidden="true"
              />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#2f2923] bg-[#120f0d] p-4">
        <Stat
          label="Current streak"
          value={`${stats.currentStreak}`}
          hint={stats.currentStreak === 1 ? "day" : "days"}
        />
        <Stat
          label="Longest streak"
          value={`${stats.longestStreak}`}
          hint="days"
        />
        <Stat
          label="This week"
          value={`${stats.daysThisWeek}`}
          hint="/ 7 days"
        />
        <Stat
          label="Days trained"
          value={`${stats.daysTrained}`}
          hint={`of ${stats.daysTracked}`}
        />
        <Stat
          label="Avg sets per session"
          value={stats.avgSetsPerDay.toFixed(1)}
        />
      </div>
    </div>
  );
}
