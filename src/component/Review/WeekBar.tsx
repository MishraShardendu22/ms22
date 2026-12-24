import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReviewWeek } from "@/lib/reviewPosts";

export const chip = (on: boolean) =>
  `h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
    on
      ? "border-accent bg-accent text-ink-inverse"
      : "border-border bg-bg-100 text-ink-muted hover:border-border-strong hover:text-ink"
  }`;

interface WeekBarProps {
  weeks: ReviewWeek[];
  current: string;
  onPick: (key: string) => void;
}

/** All weeks in one line. The arrows go one week back or on, and the open week stays in the middle. */
export default function WeekBar({ weeks, current, onPick }: WeekBarProps) {
  const line = useRef<HTMLDivElement>(null);
  const at = weeks.findIndex((week) => week.key === current);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new week is what moves the line
  useEffect(() => {
    const box = line.current;
    const open = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !open) return;
    box.scrollTo?.({
      left: open.offsetLeft - (box.clientWidth - open.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [current]);

  const step = (label: string, to: number, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      aria-label={label}
      disabled={!weeks[to]}
      onClick={() => onPick(weeks[to].key)}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-bg-100 text-ink-secondary hover:border-border-strong hover:text-ink disabled:opacity-30"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  return (
    <nav aria-label="Weeks" className="flex items-center gap-1">
      {step("Week before", at - 1, ChevronLeft)}
      <div
        ref={line}
        className="scrollbar-hide relative flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,black_1rem,black_calc(100%-1rem),transparent)]"
      >
        {weeks.map((week) => (
          <button
            key={week.key}
            type="button"
            aria-pressed={week.key === current}
            onClick={() => onPick(week.key)}
            className={`${chip(week.key === current)} flex items-center gap-2`}
          >
            {week.label}
            {week.waiting > 0 ? (
              <span className="text-xs tabular-nums opacity-70">
                {week.waiting}
              </span>
            ) : (
              <Check className="h-4 w-4" aria-label="all checked" />
            )}
          </button>
        ))}
      </div>
      {step("Week after", at + 1, ChevronRight)}
    </nav>
  );
}
