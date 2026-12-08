"use client";

import { AlignJustify, Calendar, Clock, Layers, Tag, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProcessedExperience, ProcessedTimelineData } from "./types";
import { formatDateSpan, getCompanyColor } from "./utils";

interface TimelineHorizonProps {
  experiences: ProcessedExperience[];
  timelineData: ProcessedTimelineData;
  isMobile: boolean;
}

interface LayoutTrackItem {
  exp: ProcessedExperience;
  left: number;
  width: number;
  trackIndex: number;
  spanText: string;
  isCurrent: boolean;
  durationText: string;
  companyColor: string;
}

/**
 * Greedy interval track assignment (coloring)
 * Guarantees that items that overlap in time are placed into separate logical tracks.
 * Track 0 is assigned to the one that started earliest.
 */
function computeTrackLayout(
  roles: ProcessedExperience[],
  getCapsuleLayout: (exp: ProcessedExperience) => {
    left: number;
    width: number;
  },
): { items: LayoutTrackItem[]; trackCount: number } {
  // Sort chronologically: earliest start date first.
  // If start dates are identical, longer duration comes first on Track 0.
  const sorted = [...roles].sort((a, b) => {
    const startDiff = a.startMonth.getTime() - b.startMonth.getTime();
    if (startDiff !== 0) return startDiff;
    return b.endMonth.getTime() - a.endMonth.getTime();
  });

  const tracksEnd: number[] = [];
  const items: LayoutTrackItem[] = [];
  const MIN_HORIZONTAL_GAP = 12;

  for (const exp of sorted) {
    const { left, width } = getCapsuleLayout(exp);
    const right = left + width;

    // Find the first track where this item fits without overlapping
    let assignedTrack = -1;
    for (let t = 0; t < tracksEnd.length; t++) {
      if (left >= tracksEnd[t] + MIN_HORIZONTAL_GAP) {
        assignedTrack = t;
        tracksEnd[t] = right;
        break;
      }
    }

    // If no existing track fits, allocate a new track
    if (assignedTrack === -1) {
      assignedTrack = tracksEnd.length;
      tracksEnd.push(right);
    }

    const { spanText, isCurrent, durationText } = formatDateSpan(
      exp.start_date,
      exp.end_date,
    );
    const companyColor = getCompanyColor(exp.name, exp.type);

    items.push({
      exp,
      left,
      width,
      trackIndex: assignedTrack,
      spanText,
      isCurrent,
      durationText,
      companyColor,
    });
  }

  return {
    items,
    trackCount: Math.max(1, tracksEnd.length),
  };
}

type LaneType = ProcessedExperience["type"];

const LANE_THEME: Record<
  LaneType,
  {
    title: string;
    dot: string;
    text: string;
    hoverBorder: string;
    hoveredCard: string;
  }
> = {
  work: {
    title: "Work Experience",
    dot: "bg-[#d9a55b]",
    text: "text-[#d9a55b]",
    hoverBorder: "hover:border-[#d9a55b]",
    hoveredCard:
      "border-[#d9a55b] shadow-[0_16px_36px_rgba(0,0,0,0.95),0_0_24px_rgba(217,165,91,0.28)] ring-1 ring-[#d9a55b]/40",
  },
  volunteer: {
    title: "Open Source & Community",
    dot: "bg-[#4caf7d]",
    text: "text-[#4caf7d]",
    hoverBorder: "hover:border-[#4caf7d]",
    hoveredCard:
      "border-[#4caf7d] shadow-[0_16px_36px_rgba(0,0,0,0.95),0_0_24px_rgba(76,175,125,0.28)] ring-1 ring-[#4caf7d]/40",
  },
};

type LayoutMode = "overlap" | "expanded";

interface TimelineLaneProps {
  type: LaneType;
  layout: { items: LayoutTrackItem[]; trackCount: number };
  months: ProcessedTimelineData["months"];
  monthWidth: number;
  isMobile: boolean;
  layoutMode: LayoutMode;
  onLayoutModeChange: (mode: LayoutMode) => void;
  hoveredKey: string | null;
  onHoverChange: (key: string | null) => void;
  onSelect: (exp: ProcessedExperience) => void;
}

const LAYOUT_OPTIONS: {
  mode: LayoutMode;
  label: string;
  title: string;
  Icon: typeof Layers;
}[] = [
  {
    mode: "expanded",
    label: "Expanded",
    title: "One row per role",
    Icon: AlignJustify,
  },
  {
    mode: "overlap",
    label: "Stacked",
    title: "Compact stacked view",
    Icon: Layers,
  },
];

/**
 * One lane of role cards. Each card's text sits in a sticky block, so a
 * long role keeps its title in view while the timeline scrolls past it.
 * The lane and cards use overflow-clip, not overflow-hidden, because
 * overflow-hidden would make them scroll containers and break the sticky.
 */
const TimelineLane = ({
  type,
  layout,
  months,
  monthWidth,
  isMobile,
  layoutMode,
  onLayoutModeChange,
  hoveredKey,
  onHoverChange,
  onSelect,
}: TimelineLaneProps) => {
  const theme = LANE_THEME[type];
  const isOverlap = layoutMode === "overlap";
  const cardHeight = isMobile ? 52 : 56;
  const overlapOffset = 30;
  const trackGap = 8;
  const paddingY = 12;
  const { trackCount } = layout;

  const laneHeight =
    trackCount <= 1
      ? paddingY * 2 + cardHeight
      : isOverlap
        ? paddingY * 2 + (trackCount - 1) * overlapOffset + cardHeight
        : paddingY * 2 + trackCount * cardHeight + (trackCount - 1) * trackGap;

  return (
    <div className="mb-8 last:mb-0">
      <div className="flex items-center justify-between mb-3">
        <div className="sticky left-1 flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
          <h4
            className={`text-xs font-mono uppercase tracking-widest font-bold ${theme.text}`}
          >
            {theme.title}
          </h4>
          <span className="text-[11px] font-mono text-[#8e8374]">
            · {layout.items.length} roles
          </span>
        </div>
        {trackCount > 1 && (
          <div className="sticky right-1 flex items-center gap-1 p-0.5 rounded-lg bg-[#14110f] border border-[#2f2923]">
            {LAYOUT_OPTIONS.map(({ mode, label, title, Icon }) => (
              <button
                key={mode}
                type="button"
                onClick={() => onLayoutModeChange(mode)}
                aria-pressed={layoutMode === mode}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                  layoutMode === mode
                    ? `bg-[#1e1a16] font-bold border border-[#2f2923] ${theme.text}`
                    : "text-[#8e8374] hover:text-[#f3ebdd] border border-transparent"
                }`}
                title={title}
              >
                <Icon className="w-3 h-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        style={{ height: `${laneHeight}px` }}
        className="relative bg-[#100d0b] rounded-xl border border-[#2f2923]/60 overflow-clip transition-[height] duration-300"
      >
        {months.map((m, idx) => (
          <div
            key={`${type}-grid-${m.year}-${m.month}`}
            style={{ left: `${idx * monthWidth}px` }}
            className={`absolute top-0 bottom-0 pointer-events-none border-l ${
              m.isYearStart ? "border-[#2f2923]/40" : "border-[#2f2923]/15"
            }`}
          />
        ))}

        {layout.items.map((item) => {
          const top = isOverlap
            ? paddingY + item.trackIndex * overlapOffset
            : paddingY + item.trackIndex * (cardHeight + trackGap);
          const itemKey = `${type}-${item.exp.name}-${item.exp.position}-${item.exp.start_date}`;
          const isHovered = hoveredKey === itemKey;
          const zIndex = isHovered ? 50 : isOverlap ? 10 + item.trackIndex : 10;

          return (
            <button
              key={itemKey}
              type="button"
              onClick={() => onSelect(item.exp)}
              onMouseEnter={() => onHoverChange(itemKey)}
              onMouseLeave={() => onHoverChange(null)}
              onFocus={() => onHoverChange(itemKey)}
              onBlur={() => onHoverChange(null)}
              style={{
                left: `${item.left}px`,
                width: `${item.width}px`,
                top: `${top}px`,
                height: `${cardHeight}px`,
                zIndex,
              }}
              className={`absolute block text-left rounded-xl border bg-[#161311] shadow-md overflow-clip cursor-pointer select-none transition-[border-color,box-shadow,opacity] duration-200 focus-visible:outline-none ${
                isHovered
                  ? theme.hoveredCard
                  : hoveredKey !== null
                    ? "border-[#2f2923] opacity-60"
                    : `border-[#2f2923] ${theme.hoverBorder}`
              }`}
              title={`${item.exp.position} at ${item.exp.name} (${item.spanText})`}
            >
              <span className="sticky left-2 flex w-fit max-w-full items-start gap-2.5 px-3 py-2">
                <span className="shrink-0 w-7 h-7 rounded-md bg-[#1e1a16] border border-[#2f2923] flex items-center justify-center p-0.5 overflow-hidden">
                  {item.exp.logo ? (
                    <Image
                      src={item.exp.logo}
                      alt=""
                      width={22}
                      height={22}
                      className="object-contain"
                      sizes="22px"
                    />
                  ) : (
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: item.companyColor }}
                    >
                      {item.exp.name.slice(0, 2)}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex flex-col gap-1 leading-none">
                  <span className="flex items-center gap-1.5 min-w-0 h-4">
                    <span className="truncate text-xs font-semibold text-[#f3ebdd]">
                      {item.exp.position}
                    </span>
                    <span
                      className={`truncate text-[10px] font-mono ${theme.text}`}
                    >
                      · {item.exp.name}
                    </span>
                    {item.isCurrent && (
                      <span
                        className={`shrink-0 w-1.5 h-1.5 rounded-full ${theme.dot} animate-pulse`}
                        title="Active role"
                      />
                    )}
                  </span>
                  <span className="truncate text-[10px] font-mono text-[#8e8374]">
                    {item.spanText}
                    {item.durationText && (
                      <span className="text-[#b9ae9d]">
                        {" "}
                        · {item.durationText}
                      </span>
                    )}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const TimelineHorizon = ({
  experiences,
  timelineData,
  isMobile,
}: TimelineHorizonProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const now = useMemo(() => new Date(), []);
  const [selectedExp, setSelectedExp] = useState<ProcessedExperience | null>(
    null,
  );
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("expanded");
  const [hoveredExpKey, setHoveredExpKey] = useState<string | null>(null);

  const workRoles = useMemo(
    () => experiences.filter((e) => e.type === "work"),
    [experiences],
  );
  const volunteerRoles = useMemo(
    () => experiences.filter((e) => e.type === "volunteer"),
    [experiences],
  );

  const monthWidth = isMobile ? 95 : 130;
  const totalMonths = timelineData.months.length;
  const boardWidth = Math.max(totalMonths * monthWidth, 960);

  const getMonthIndex = useCallback(
    (date: Date) => {
      return timelineData.months.findIndex(
        (m) => m.year === date.getFullYear() && m.month === date.getMonth(),
      );
    },
    [timelineData.months],
  );

  const getCapsuleLayout = useCallback(
    (exp: ProcessedExperience) => {
      const startIndex = getMonthIndex(exp.startMonth);
      const effectiveEnd = exp.end_date ? exp.endMonth : now;
      const endIndex = getMonthIndex(effectiveEnd);

      const safeStart = Math.max(startIndex, 0);
      const safeEnd = endIndex >= 0 ? endIndex : totalMonths - 1;

      const left = safeStart * monthWidth + 12;
      const durationMonths = Math.max(1, safeEnd - safeStart + 1);
      const minCardWidth = isMobile ? 180 : 220;
      const calculatedWidth = durationMonths * monthWidth - 24;
      const width = Math.max(calculatedWidth, minCardWidth);

      return { left, width };
    },
    [getMonthIndex, now, totalMonths, monthWidth, isMobile],
  );

  // Compute track layouts for work and volunteer lanes
  const workLayout = useMemo(
    () => computeTrackLayout(workRoles, getCapsuleLayout),
    [workRoles, getCapsuleLayout],
  );

  const volunteerLayout = useMemo(
    () => computeTrackLayout(volunteerRoles, getCapsuleLayout),
    [volunteerRoles, getCapsuleLayout],
  );

  // Open on the most recent activity: put the right edge of the latest
  // role about one month from the right of the view, so the screen starts
  // full of cards instead of empty months after the last role ended.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || totalMonths === 0) return;
    const latestRight = Math.max(
      0,
      ...[...workLayout.items, ...volunteerLayout.items].map(
        (item) => item.left + item.width,
      ),
    );
    container.scrollLeft = Math.max(
      0,
      latestRight + monthWidth - container.clientWidth,
    );
  }, [totalMonths, monthWidth, workLayout, volunteerLayout]);

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedExp(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const earliestYear =
    timelineData.months.length > 0 ? timelineData.months[0].year : 2024;
  const currentYear = now.getFullYear();

  return (
    <div className="relative rounded-2xl border border-[#2f2923] bg-[#161311] overflow-hidden shadow-2xl">
      {/* Scrollable Container */}
      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-visible p-4 sm:p-6 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-[#161311] [&::-webkit-scrollbar-thumb]:bg-[#2f2923] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-[#d9a55b]/50"
      >
        <div style={{ width: `${boardWidth}px` }} className="relative">
          {/* Timeline Months Track Header */}
          <div className="relative h-14 border-b border-[#2f2923] mb-6 flex items-center select-none">
            {timelineData.months.map((m, idx) => {
              const isCurrent =
                m.year === now.getFullYear() && m.month === now.getMonth();
              return (
                <div
                  key={`${m.year}-${m.month}`}
                  style={{
                    left: `${idx * monthWidth}px`,
                    width: `${monthWidth}px`,
                  }}
                  className="absolute flex flex-col items-center"
                >
                  <div
                    className={`text-[11px] font-mono font-medium transition-colors ${
                      isCurrent
                        ? "text-[#d9a55b] font-bold"
                        : m.isYearStart
                          ? "text-[#f3ebdd] font-semibold"
                          : "text-[#8e8374]"
                    }`}
                  >
                    {m.monthName} {m.isYearStart && m.year}
                  </div>

                  {/* Tick marker */}
                  <div
                    className={`mt-2 w-1.5 h-1.5 rounded-full ${
                      isCurrent
                        ? "bg-[#d9a55b] ring-4 ring-[#d9a55b]/20"
                        : m.isYearStart
                          ? "bg-[#8e8374]"
                          : "bg-[#2f2923]"
                    }`}
                  />

                  {isCurrent && (
                    <span className="absolute -top-5 px-1.5 py-0.5 rounded bg-[#d9a55b] text-[#0e0c0a] text-[9px] font-mono font-bold uppercase tracking-wider shadow-sm">
                      Now
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {(["work", "volunteer"] as const).map((type) => {
            const layout = type === "work" ? workLayout : volunteerLayout;
            if (layout.items.length === 0) return null;
            return (
              <TimelineLane
                key={type}
                type={type}
                layout={layout}
                months={timelineData.months}
                monthWidth={monthWidth}
                isMobile={isMobile}
                layoutMode={layoutMode}
                onLayoutModeChange={setLayoutMode}
                hoveredKey={hoveredExpKey}
                onHoverChange={setHoveredExpKey}
                onSelect={setSelectedExp}
              />
            );
          })}
        </div>
      </div>

      {/* Trajectory Navigation Footer Tip */}
      <div className="px-6 py-3 border-t border-[#2f2923] bg-[#100d0b] flex items-center justify-between text-xs font-mono text-[#8e8374] select-none">
        <span>← Scroll horizontally to explore timeline →</span>
        <span className="text-[#d9a55b]">
          Active Horizon: {earliestYear} — {currentYear}
        </span>
      </div>

      {/* Interactive Milestone Detail Inspection Modal */}
      {selectedExp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setSelectedExp(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setSelectedExp(null);
          }}
        >
          <div
            role="document"
            tabIndex={-1}
            className="w-full max-w-lg rounded-2xl border border-[#2f2923] bg-[#161311] p-6 shadow-2xl relative space-y-5 animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="shrink-0 w-12 h-12 rounded-xl bg-[#1e1a16] border border-[#2f2923] flex items-center justify-center p-1.5 overflow-hidden">
                  {selectedExp.logo ? (
                    <Image
                      src={selectedExp.logo}
                      alt={selectedExp.name}
                      width={36}
                      height={36}
                      className="object-contain"
                      sizes="36px"
                    />
                  ) : (
                    <span className="text-sm font-bold text-[#d9a55b]">
                      {selectedExp.name.slice(0, 2)}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[#f3ebdd] font-heading truncate">
                    {selectedExp.position}
                  </h3>
                  <p
                    className="text-xs font-mono truncate"
                    style={{
                      color:
                        selectedExp.type === "work" ? "#d9a55b" : "#4caf7d",
                    }}
                  >
                    {selectedExp.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedExp(null)}
                className="p-1.5 rounded-lg bg-[#1e1a16] hover:bg-[#25201b] border border-[#2f2923] text-[#8e8374] hover:text-[#f3ebdd] transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Meta Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono border ${
                  selectedExp.type === "work"
                    ? "bg-[#d9a55b]/10 text-[#d9a55b] border-[#d9a55b]/30"
                    : "bg-[#4caf7d]/10 text-[#4caf7d] border-[#4caf7d]/30"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>
                  {selectedExp.type === "work"
                    ? "Work Experience"
                    : "Open Source & Community"}
                </span>
              </span>

              {formatDateSpan(selectedExp.start_date, selectedExp.end_date)
                .isCurrent && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Active Role
                </span>
              )}
            </div>

            {/* Tenure & Timeline Info */}
            <div className="p-3.5 rounded-xl bg-[#120f0d] border border-[#2f2923] space-y-1.5 text-xs font-mono">
              <div className="flex items-center justify-between text-[#8e8374]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#d9a55b]" />
                  Tenure Period
                </span>
                <span className="text-[#f3ebdd]">
                  {
                    formatDateSpan(selectedExp.start_date, selectedExp.end_date)
                      .spanText
                  }
                </span>
              </div>
              <div className="flex items-center justify-between text-[#8e8374]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#d9a55b]" />
                  Duration
                </span>
                <span className="text-[#d9a55b]">
                  {formatDateSpan(selectedExp.start_date, selectedExp.end_date)
                    .durationText || "Present"}
                </span>
              </div>
            </div>

            {/* Description (if provided) */}
            {selectedExp.description && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8e8374]">
                  Overview
                </span>
                <p className="text-xs text-[#b9ae9d] leading-relaxed whitespace-pre-wrap bg-[#120f0d] p-3 rounded-xl border border-[#2f2923]/60 max-h-48 overflow-y-auto font-sans">
                  {selectedExp.description}
                </p>
              </div>
            )}

            {/* Technologies */}
            {selectedExp.technologies &&
              selectedExp.technologies.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8e8374]">
                    Technologies &amp; Tools
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedExp.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-[#1e1a16] text-[#b9ae9d] border border-[#2f2923]"
                      >
                        <Tag className="w-2.5 h-2.5 text-[#d9a55b]/70" />
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            {/* Close Action */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedExp(null)}
                className="px-4 py-2 rounded-lg bg-[#1e1a16] hover:bg-[#25201b] border border-[#2f2923] text-xs font-mono text-[#f3ebdd] transition-colors cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
