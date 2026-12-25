import type { Nutrition, NutritionDay } from "@/lib/gym";
import { formatShortDate } from "./format";

const W = 640;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 26, left: 40 };
const STEP = 25;

const kcal = (v: number) => `${Math.round(v).toLocaleString("en-US")} kcal`;
const grams = (v: number) => `${Math.round(v)} g`;

/**
 * Calories and protein per day on one scale: percent of their own target. The
 * dotted grey line at 100% is the target of both.
 */
export function NutritionChart({ nutrition }: { nutrition: Nutrition }) {
  const { days, target } = nutrition;
  const first = days[0];
  const last = days[days.length - 1];
  const proteinTarget =
    target.proteinMax > target.proteinMin
      ? `${target.proteinMin}–${target.proteinMax} g`
      : `${target.proteinMin} g`;
  const series = [
    {
      name: "Calories",
      color: "#c8923f",
      goal: kcal(target.kcal),
      latest: kcal(last.kcal),
      percent: (d: NutritionDay) => (d.kcal / target.kcal) * 100,
    },
    {
      name: "Protein",
      color: "#4a90d9",
      goal: proteinTarget,
      latest: grams(last.protein),
      percent: (d: NutritionDay) => (d.protein / target.proteinMin) * 100,
    },
  ];

  const values = days.flatMap((d) => series.map((s) => s.percent(d)));
  const lo = Math.min(75, Math.floor(Math.min(...values) / STEP) * STEP);
  const hi = Math.max(125, Math.ceil(Math.max(...values) / STEP) * STEP);
  const ticks = Array.from(
    { length: (hi - lo) / STEP + 1 },
    (_, i) => lo + i * STEP,
  );

  const t0 = Date.parse(first.date);
  const span = Math.max(Date.parse(last.date) - t0, 1);
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (d: string) =>
    days.length === 1
      ? PAD.left + iw / 2
      : PAD.left + ((Date.parse(d) - t0) / span) * iw;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih;
  const column = Math.min(iw / (span / 86_400_000 + 1), 60);

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-xs text-[#8e8374]">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-2">
            <svg width="18" height="8" aria-hidden="true">
              <line
                x1="0"
                x2="18"
                y1="4"
                y2="4"
                stroke={s.color}
                strokeWidth={2}
              />
              <circle cx="9" cy="4" r="3.5" fill={s.color} />
            </svg>
            <span>
              {s.name}{" "}
              <span className="font-semibold text-[#f3ebdd]">{s.latest}</span>
            </span>
          </span>
        ))}
        <span className="inline-flex items-center gap-2">
          <svg width="18" height="8" aria-hidden="true">
            <line
              x1="1"
              x2="18"
              y1="4"
              y2="4"
              stroke="#a8a29e"
              strokeWidth={2}
              strokeDasharray="0.1 5"
              strokeLinecap="round"
            />
          </svg>
          <span>
            Target {series[0].goal}, {series[1].goal}
          </span>
        </span>
        <span>Latest: {formatShortDate(last.date)}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label={`Calories and protein per day as a percentage of target, ${first.date} to ${last.date}`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke={v === 100 ? "#a8a29e" : "#2f2923"}
              strokeWidth={v === 100 ? 2 : 1}
              strokeDasharray={v === 100 ? "0.1 5" : undefined}
              vectorEffect="non-scaling-stroke"
              strokeLinecap={v === 100 ? "round" : undefined}
            />
            <text
              x={PAD.left - 6}
              y={y(v) + 3}
              textAnchor="end"
              className={
                v === 100
                  ? "fill-[#f3ebdd] font-mono"
                  : "fill-[#8e8374] font-mono"
              }
              fontSize={10}
            >
              {v}%
            </text>
          </g>
        ))}
        <text
          x={PAD.left}
          y={H - 6}
          className="fill-[#8e8374] font-mono"
          fontSize={10}
        >
          {formatShortDate(first.date)}
        </text>
        {days.length > 1 && (
          <text
            x={W - PAD.right}
            y={H - 6}
            textAnchor="end"
            className="fill-[#8e8374] font-mono"
            fontSize={10}
          >
            {formatShortDate(last.date)}
          </text>
        )}
        {series.map((s) => (
          <g key={s.name}>
            <path
              d={days
                .map(
                  (d, i) =>
                    `${i === 0 ? "M" : "L"}${x(d.date).toFixed(1)},${y(s.percent(d)).toFixed(1)}`,
                )
                .join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {days.map((d) => (
              <circle
                key={d.date}
                cx={x(d.date)}
                cy={y(s.percent(d))}
                r={4}
                fill={s.color}
                stroke="#161311"
                strokeWidth={2}
              />
            ))}
          </g>
        ))}
        {days.map((d) => (
          <rect
            key={d.date}
            x={x(d.date) - column / 2}
            y={PAD.top}
            width={column}
            height={ih}
            className="fill-transparent hover:fill-[#f3ebdd]/5"
          >
            <title>
              {[
                `${formatShortDate(d.date)}${d.partial ? " (not everything was logged)" : ""}`,
                `Calories: ${kcal(d.kcal)}, ${Math.round(series[0].percent(d))}% of target`,
                `Protein: ${grams(d.protein)}, ${Math.round(series[1].percent(d))}% of target`,
              ].join("\n")}
            </title>
          </rect>
        ))}
      </svg>
      <details className="font-mono text-xs text-[#8e8374]">
        <summary className="cursor-pointer hover:text-[#f3ebdd]">
          Show the numbers
        </summary>
        <table className="mt-2 w-full max-w-md text-left tabular-nums">
          <thead>
            <tr>
              <th className="py-1 font-normal">Day</th>
              <th className="py-1 text-right font-normal">Calories</th>
              <th className="py-1 text-right font-normal">Protein</th>
            </tr>
          </thead>
          <tbody className="text-[#b9ae9d]">
            {[...days].reverse().map((d) => (
              <tr key={d.date} className="border-t border-[#2f2923]">
                <td className="py-1">
                  {formatShortDate(d.date)}
                  {d.partial && " (partial)"}
                </td>
                <td className="py-1 text-right">{kcal(d.kcal)}</td>
                <td className="py-1 text-right">{grams(d.protein)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
