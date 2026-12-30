import type { ExerciseSeries } from "@/lib/gym";
import { formatShortDate } from "./format";

const W = 320;
const H = 150;
const PAD = { top: 14, right: 14, bottom: 24, left: 36 };

/**
 * One lift: heaviest working load per session over time (single series,
 * server-rendered SVG). A retired lift is drawn in grey with its last day.
 */
export function LiftChart({
  series,
  retired = false,
}: {
  series: ExerciseSeries;
  retired?: boolean;
}) {
  const color = retired ? "#8e8374" : "#d9a55b";
  const pts = series.points;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const best = pts.reduce((a, b) => (b.topLoad > a.topLoad ? b : a));

  const t0 = Date.parse(first.date);
  const t1 = Date.parse(last.date);
  const span = Math.max(t1 - t0, 1);
  const loads = pts.map((p) => p.topLoad);
  const minL = Math.min(...loads);
  const maxL = Math.max(...loads);
  const lo = Math.max(0, minL - (maxL - minL) * 0.15 - 1);
  const hi = maxL + (maxL - minL) * 0.1 + 1;

  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (d: string) => PAD.left + ((Date.parse(d) - t0) / span) * iw;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih;

  const path = pts
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${x(p.date).toFixed(1)},${y(p.topLoad).toFixed(1)}`,
    )
    .join(" ");
  const change =
    first.topLoad > 0
      ? ((last.topLoad - first.topLoad) / first.topLoad) * 100
      : 0;
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v * 4) / 4);
  const unit =
    series.loadBasis && series.loadBasis !== "machine stack"
      ? ` (${series.loadBasis})`
      : "";

  return (
    <figure className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4 flex flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-[#f3ebdd]">
          {series.name}
        </span>
        <span
          className={`font-mono text-xs ${change > 0 && !retired ? "text-[#d9a55b]" : "text-[#8e8374]"}`}
        >
          {retired
            ? `last done ${formatShortDate(last.date)}`
            : `${change > 0 ? "+" : ""}${change.toFixed(0)}%`}
        </span>
      </figcaption>
      <p className="font-mono text-[11px] text-[#8e8374]">
        {first.topLoad} → {last.topLoad} kg{unit} · best {best.topLoad} kg ×{" "}
        {best.repsAtTop}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label={`${series.name}: heaviest working set went from ${first.topLoad} kg on ${first.date} to ${last.topLoad} kg on ${last.date}`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke="#2f2923"
              strokeWidth={1}
              strokeDasharray="2 4"
            />
            <text
              x={PAD.left - 6}
              y={y(v) + 3}
              textAnchor="end"
              className="fill-[#8e8374] font-mono"
              fontSize={9}
            >
              {v}
            </text>
          </g>
        ))}
        <text
          x={PAD.left}
          y={H - 6}
          className="fill-[#8e8374] font-mono"
          fontSize={9}
        >
          {formatShortDate(first.date)}
        </text>
        <text
          x={W - PAD.right}
          y={H - 6}
          textAnchor="end"
          className="fill-[#8e8374] font-mono"
          fontSize={9}
        >
          {formatShortDate(last.date)}
        </text>
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {pts.map((p) => (
          <g key={p.date} className="group">
            <circle
              cx={x(p.date)}
              cy={y(p.topLoad)}
              r={4}
              fill={color}
              stroke="#161311"
              strokeWidth={2}
            />
            {/* Larger invisible hit target for the native tooltip */}
            <circle cx={x(p.date)} cy={y(p.topLoad)} r={10} fill="transparent">
              <title>
                {`${p.date}: ${p.topLoad} kg × ${p.repsAtTop} reps (top set) · ${p.sets} sets`}
              </title>
            </circle>
          </g>
        ))}
      </svg>
    </figure>
  );
}
