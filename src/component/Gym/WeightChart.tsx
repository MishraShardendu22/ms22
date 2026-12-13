import type { WeightPoint } from "@/lib/gym";
import { formatShortDate } from "./format";

const W = 640;
const H = 200;
const PAD = { top: 16, right: 16, bottom: 26, left: 40 };

function signedKg(v: number): string {
  return `${v > 0 ? "+" : ""}${v.toFixed(1)} kg`;
}

/** Body weight, one point per weigh-in, spaced by date so skipped days show as gaps. */
export function WeightChart({ points }: { points: WeightPoint[] }) {
  const first = points[0];
  const last = points[points.length - 1];
  const t0 = Date.parse(first.date);
  const span = Math.max(Date.parse(last.date) - t0, 1);
  const values = points.map((p) => p.kg);
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const pad = Math.max((maxV - minV) * 0.2, 0.3);
  const lo = Math.floor((minV - pad) * 2) / 2;
  const hi = Math.ceil((maxV + pad) * 2) / 2;

  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (d: string) =>
    points.length === 1
      ? PAD.left + iw / 2
      : PAD.left + ((Date.parse(d) - t0) / span) * iw;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih;
  const path = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`,
    )
    .join(" ");
  const ticks = [lo, (lo + hi) / 2, hi];

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-xs text-[#8e8374]">
        <span>
          Latest{" "}
          <span className="text-base font-semibold text-[#f3ebdd]">
            {last.kg} kg
          </span>{" "}
          on {formatShortDate(last.date)}
        </span>
        {points.length > 1 && (
          <span
            className={last.kg > first.kg ? "text-[#d9a55b]" : "text-[#8e8374]"}
          >
            {signedKg(last.kg - first.kg)} since {formatShortDate(first.date)}
          </span>
        )}
        <span>{points.length} weigh-ins</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label={`Body weight went from ${first.kg} kg on ${first.date} to ${last.kg} kg on ${last.date}`}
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
              fontSize={10}
            >
              {v.toFixed(1)}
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
        {points.length > 1 && (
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
        <path
          d={path}
          fill="none"
          stroke="#d9a55b"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {points.map((p) => (
          <g key={p.date}>
            <circle
              cx={x(p.date)}
              cy={y(p.kg)}
              r={4}
              fill="#d9a55b"
              stroke="#161311"
              strokeWidth={2}
            />
            <circle cx={x(p.date)} cy={y(p.kg)} r={10} fill="transparent">
              <title>{`${p.date}: ${p.kg} kg`}</title>
            </circle>
          </g>
        ))}
      </svg>
    </figure>
  );
}
