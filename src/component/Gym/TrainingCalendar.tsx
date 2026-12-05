import { formatShortDate } from "./format";

const CELL = 14;
const GAP = 3;
const DAYS = [
  { key: "sun", label: "" },
  { key: "mon", label: "M" },
  { key: "tue", label: "" },
  { key: "wed", label: "W" },
  { key: "thu", label: "" },
  { key: "fri", label: "F" },
  { key: "sat", label: "" },
];

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Single-hue sequential steps on the dark surface: more logged sets, stronger accent. */
function cellColor(sets: number): string {
  if (sets === 0) return "#1e1a16";
  if (sets <= 6) return "rgba(217,165,91,0.35)";
  if (sets <= 12) return "rgba(217,165,91,0.6)";
  if (sets <= 18) return "rgba(217,165,91,0.8)";
  return "#d9a55b";
}

/** GitHub-style grid: one column per week (Sunday first), one cell per day. */
export function TrainingCalendar({
  setsPerDay,
  firstDate,
  today,
}: {
  setsPerDay: Record<string, number>;
  firstDate: string;
  today: string;
}) {
  const start = addDays(
    firstDate,
    -new Date(`${firstDate}T00:00:00Z`).getUTCDay(),
  );
  const weeks: string[][] = [];
  for (let day = start; day <= today; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  const width = 18 + weeks.length * (CELL + GAP);
  const height = 7 * (CELL + GAP);

  return (
    <div className="overflow-x-auto">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Training calendar: logged sets per day"
      >
        {DAYS.map((d, i) => (
          <text
            key={d.key}
            x={0}
            y={i * (CELL + GAP) + CELL - 3}
            fontSize={9}
            className="fill-[#8e8374] font-mono"
          >
            {d.label}
          </text>
        ))}
        {weeks.map((week, wi) =>
          week.map((day, di) => {
            if (day > today) return null;
            const sets = setsPerDay[day] ?? 0;
            return (
              <rect
                key={day}
                x={18 + wi * (CELL + GAP)}
                y={di * (CELL + GAP)}
                width={CELL}
                height={CELL}
                rx={3}
                fill={cellColor(sets)}
              >
                <title>
                  {sets > 0
                    ? `${formatShortDate(day)}: ${sets} sets logged`
                    : `${formatShortDate(day)}: nothing logged`}
                </title>
              </rect>
            );
          }),
        )}
      </svg>
    </div>
  );
}
