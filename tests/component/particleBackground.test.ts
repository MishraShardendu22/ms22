import { describe, expect, it } from "vitest";
import {
  BINDUS,
  isInside,
  OM,
  SWASTIK,
  sampleSolid,
} from "@/component/ParticleBackground/shapes";
import {
  BURST,
  SWASTIK_DONE,
  scrollTarget,
} from "@/component/ParticleBackground/timeline";

describe("particle background shapes", () => {
  it("draws the right-facing Hindu swastik, not its mirror image", () => {
    // Top arm bends right, right arm bends down, bottom left, left up.
    expect(isInside(SWASTIK, 0.7, -0.9)).toBe(true);
    expect(isInside(SWASTIK, 0.9, 0.7)).toBe(true);
    expect(isInside(SWASTIK, -0.7, 0.9)).toBe(true);
    expect(isInside(SWASTIK, -0.9, -0.7)).toBe(true);
    expect(isInside(SWASTIK, -0.5, -0.9)).toBe(false);
  });

  it("keeps the four dots clear of the arms", () => {
    expect(BINDUS).toHaveLength(4);
    for (const [x, y] of BINDUS) expect(isInside(SWASTIK, x, y)).toBe(false);
  });

  it("places every particle within the shape's bounds", () => {
    for (const points of [
      sampleSolid(SWASTIK, 600, BINDUS),
      sampleSolid(OM, 600),
    ]) {
      expect(points).toHaveLength(600);
      for (const p of points) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(1.1);
        expect(Math.abs(p.y)).toBeLessThanOrEqual(1.1);
        expect(Math.hypot(p.nx, p.ny, p.nz)).toBeCloseTo(1);
      }
    }
  });
});

describe("scrollTarget", () => {
  it("follows the scroll on long pages", () => {
    expect(scrollTarget(0, 4000, 800)).toBe(0);
    expect(scrollTarget(2000, 4000, 800)).toBe(0.5);
    expect(scrollTarget(4100, 4000, 800)).toBe(1);
  });

  it("rests on the swastik when the page barely scrolls", () => {
    const rest = scrollTarget(0, 0, 800);
    expect(rest).toBeGreaterThan(SWASTIK_DONE);
    expect(rest).toBeLessThan(BURST);
  });
});
