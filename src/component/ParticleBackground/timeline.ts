/** Points along the page scroll, 0 to 1. The gaps between them are rests. */
export const SWASTIK_DONE = 0.26;
export const BURST = 0.42;
export const OM_DONE = 0.92;

/** Pages that scroll less than this many screens rest on the swastik. */
const MIN_SCREENS = 0.6;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const ease = (p: number) =>
  p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;

/** Where the animation should be for a scroll position. */
export function scrollTarget(
  scrollY: number,
  scrollable: number,
  viewport: number,
): number {
  if (scrollable < viewport * MIN_SCREENS) {
    return (SWASTIK_DONE + BURST) / 2;
  }
  return clamp01(scrollY / scrollable);
}
