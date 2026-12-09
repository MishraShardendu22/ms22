import { formatShortDate } from "@/component/Gym";
import { type DailyPoint, formatCount } from "@/lib/claudeUsage";

const W = 640;
const H = 180;
const PAD = { top: 16, right: 12, bottom: 26, left: 44 };

export function DailyTokensChart({ days }: { days: DailyPoint[] }) {
  if (days.length === 0) return null;
  const max = Math.max(...days.map((d) => d.tokens), 1);
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const slot = iw / days.length;
  const bw = Math.max(1, Math.min(14, slot - 1));
  const y = (v: number) => PAD.top + (1 - v / max) * ih;
  const base = PAD.top + ih;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto"
      role="img"
      aria-label="Claude Code tokens per day"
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
            {formatCount(v)}
          </text>
        </g>
      ))}
      {days.map((d, i) => {
        const cx = PAD.left + slot * i + slot / 2;
        const h = d.tokens > 0 ? Math.max(base - y(d.tokens), 1) : 0;
        return (
          <g key={d.date}>
            <rect
              x={cx - bw / 2}
              y={base - h}
              width={bw}
              height={h}
              rx={Math.min(2, bw / 2)}
              fill="#d9a55b"
              opacity={0.85}
            />
            <rect
              x={cx - slot / 2}
              y={PAD.top}
              width={slot}
              height={ih}
              fill="transparent"
            >
              <title>
                {`${d.date}: ${formatCount(d.tokens)} tokens, ${d.messages} messages, ${d.toolCalls} tool calls`}
              </title>
            </rect>
            {(i === 0 || i === days.length - 1) && (
              <text
                x={cx}
                y={H - 8}
                textAnchor={i === 0 ? "start" : "end"}
                fontSize={9}
                className="fill-[#8e8374] font-mono"
              >
                {formatShortDate(d.date)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
