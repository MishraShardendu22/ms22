import type { WeeklyVolume } from "@/lib/gym";
import { formatShortDate, formatTonnes } from "./format";

const W = 640;
const H = 180;
const PAD = { top: 16, right: 12, bottom: 26, left: 44 };

/** Total logged load × reps per training week (weeks start Sunday). */
export function WeeklyVolumeChart({ weeks }: { weeks: WeeklyVolume[] }) {
  if (weeks.length === 0) return null;
  const max = Math.max(...weeks.map((w) => w.volume), 1);
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const slot = iw / weeks.length;
  const bw = Math.min(36, slot - 2);
  const y = (v: number) => PAD.top + (1 - v / max) * ih;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto"
      role="img"
      aria-label="Weekly training volume"
    >
      {[0, max / 2, max].map((v) => (
        <g key={v}>
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(v)}
            y2={y(v)}
            stroke="#2f2923"
            strokeWidth={1}
            strokeDasharray={v === 0 ? undefined : "2 4"}
          />
          <text
            x={PAD.left - 6}
            y={y(v) + 3}
            textAnchor="end"
            fontSize={9}
            className="fill-[#8e8374] font-mono"
          >
            {formatTonnes(v)}
          </text>
        </g>
      ))}
      {weeks.map((w, i) => {
        const cx = PAD.left + slot * i + slot / 2;
        const top = y(w.volume);
        const h = Math.max(PAD.top + ih - top, w.volume > 0 ? 2 : 0);
        const r = Math.min(4, bw / 2, h);
        const x0 = cx - bw / 2;
        const base = PAD.top + ih;
        // Rounded data end at the top, square on the baseline
        const d = `M${x0},${base} V${base - h + r} Q${x0},${base - h} ${x0 + r},${base - h} H${x0 + bw - r} Q${x0 + bw},${base - h} ${x0 + bw},${base - h + r} V${base} Z`;
        return (
          <g key={w.weekStart}>
            <path d={d} fill="#d9a55b" opacity={0.85} />
            <rect
              x={cx - slot / 2}
              y={PAD.top}
              width={slot}
              height={ih}
              fill="transparent"
            >
              <title>
                {`Week of ${w.weekStart}: ${formatTonnes(w.volume)} across ${w.sets} sets`}
              </title>
            </rect>
            {(i === 0 || i === weeks.length - 1 || weeks.length <= 8) && (
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                fontSize={9}
                className="fill-[#8e8374] font-mono"
              >
                {formatShortDate(w.weekStart)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
