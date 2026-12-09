import { formatShortDate } from "@/component/Gym";
import { type DailyPoint, formatCount } from "@/lib/claudeUsage";
import { trainingStats } from "@/lib/gym";

const CELL = 15;
const GAP = 4;
const STEP = CELL + GAP;
const LEFT = 26;
const TOP = 16;
const MIN_WEEKS = 20;
const MAX_WEEKS = 53;
const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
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
const EMPTY = "#1e1a16";
const RAMP = [
  "rgba(217,165,91,0.28)",
  "rgba(217,165,91,0.5)",
  "rgba(217,165,91,0.75)",
  "#d9a55b",
];

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function weekStart(date: string): string {
  return addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
}

/** Quartile cut points over active days, so the ramp spreads evenly whatever the scale. */
export function tokenThresholds(tokens: number[]): number[] {
  const sorted = tokens.filter((t) => t > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  return [0.25, 0.5, 0.75].map(
    (q) => sorted[Math.floor(q * (sorted.length - 1))],
  );
}

function fillFor(tokens: number, thresholds: number[]): string {
  if (tokens <= 0) return EMPTY;
  const level = thresholds.filter((t) => tokens > t).length;
  return RAMP[Math.min(level, RAMP.length - 1)];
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

/** GitHub-style activity grid (one column per week, Sunday on top), shaded by tokens per day. */
export function UsageHeatmap({
  days,
  firstDate,
  today,
  favoriteModel,
}: {
  days: DailyPoint[];
  firstDate: string;
  today: string;
  favoriteModel: string;
}) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const thresholds = tokenThresholds(days.map((d) => d.tokens));
  const activity = Object.fromEntries(
    days.filter((d) => d.messages > 0).map((d) => [d.date, d.messages]),
  );
  const stats = trainingStats(activity, firstDate, today);
  const busiest = days.reduce<DailyPoint | null>(
    (best, d) => (!best || d.messages > best.messages ? d : best),
    null,
  );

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
            aria-label={`Claude Code activity: ${stats.daysTrained} active days since ${firstDate}`}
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
            {DAY_LABELS.map((label, i) => (
              <text
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed weekday rows
                key={i}
                x={0}
                y={TOP + i * STEP + CELL - 4}
                fontSize={7}
                className="fill-[#8e8374] font-mono"
              >
                {label}
              </text>
            ))}
            {weeks.map((w, wi) =>
              Array.from({ length: 7 }, (_, di) => {
                const date = addDays(w, di);
                if (date > today) return null;
                const x = LEFT + wi * STEP;
                const y = TOP + di * STEP;
                if (date < firstDate.slice(0, 10)) {
                  return (
                    <circle
                      key={date}
                      cx={x + CELL / 2}
                      cy={y + CELL / 2}
                      r={1.5}
                      fill="#2f2923"
                    />
                  );
                }
                const day = byDate.get(date);
                const isToday = date === today;
                return (
                  <rect
                    key={date}
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={3}
                    fill={fillFor(day?.tokens ?? 0, thresholds)}
                    stroke={isToday ? "#f3ebdd" : "none"}
                    strokeWidth={isToday ? 1.5 : 0}
                  >
                    <title>
                      {`${formatShortDate(date)}${isToday ? " (today)" : ""}: ${
                        day && day.tokens > 0
                          ? `${formatCount(day.tokens)} tokens, ${day.messages} messages, ${day.toolCalls} tool calls`
                          : "no usage"
                      }`}
                    </title>
                  </rect>
                );
              }),
            )}
          </svg>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 font-mono text-[11px] text-[#8e8374]">
          Less
          {[EMPTY, ...RAMP].map((fill) => (
            <span
              key={fill}
              className="inline-block h-3 w-3 rounded-[3px]"
              style={{ background: fill }}
              aria-hidden="true"
            />
          ))}
          More
        </div>
      </div>

      <div className="rounded-xl border border-[#2f2923] bg-[#120f0d] p-4">
        <Stat label="Favorite model" value={favoriteModel} />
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
          label="Active days"
          value={`${stats.daysTrained}`}
          hint={`of ${stats.daysTracked}`}
        />
        {busiest && (
          <Stat
            label="Most active day"
            value={formatShortDate(busiest.date)}
            hint={`${formatCount(busiest.messages)} msgs`}
          />
        )}
      </div>
    </div>
  );
}
