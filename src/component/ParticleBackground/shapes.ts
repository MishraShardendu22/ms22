import { OM_OUTLINE } from "./omOutline";

export type Point = [number, number];

/** Which surface of the solid a particle sits on. Doubles as a colour index. */
export const SIDE = 0;
export const FACE = 1;
export const EDGE = 2;

export interface SurfacePoint {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  kind: number;
}

/** Half the thickness of a swastik arm; the shape spans -1 to 1. */
const ARM = 0.13;
/** Half the depth of both solids. */
const DEPTH = 0.17;
/** Radius of the four dots, which are spheres. */
const BINDU = 0.12;
const EDGE_SHARE = 0.26;
const SIDE_SHARE = 0.5;
const BINDU_SHARE = 0.62;

const quarterTurns = ([x, y]: Point, n: number): Point =>
  n ? quarterTurns([-y, x], n - 1) : [x, y];

// One arm, bending right at the top. Clockwise quarter turns give the others.
const TOP_ARM: Point[] = [
  [-ARM, -ARM],
  [-ARM, -1],
  [1, -1],
  [1, 2 * ARM - 1],
  [ARM, 2 * ARM - 1],
];
const TURNS = [0, 1, 2, 3];

export const SWASTIK: Point[][] = [
  TURNS.flatMap((n) => TOP_ARM.map((p) => quarterTurns(p, n))),
];
export const BINDUS: Point[] = TURNS.map((n) => quarterTurns([0.44, -0.44], n));

export const OM: Point[][] = OM_OUTLINE.map((flat) =>
  Array.from(
    { length: flat.length / 2 },
    (_, i): Point => [flat[i * 2] / 1000, flat[i * 2 + 1] / 1000],
  ),
);

/** Non-zero winding test, so overlapping font contours count as filled. */
export function isInside(contours: Point[][], x: number, y: number): boolean {
  let winding = 0;
  for (const c of contours) {
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const [ax, ay] = c[j];
      const [bx, by] = c[i];
      if (ay <= y === by <= y) continue;
      if (((bx - ax) * (y - ay)) / (by - ay) + ax > x) {
        winding += by > ay ? 1 : -1;
      }
    }
  }
  return winding !== 0;
}

/** Spreads `count` particles over an extruded solid with the given outline. */
export function sampleSolid(
  contours: Point[][],
  count: number,
  spheres: Point[] = [],
): SurfacePoint[] {
  const walls = contours
    .flatMap((c) =>
      c.map((a, i) => {
        const b = c[(i + 1) % c.length];
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
        const nx = (b[1] - a[1]) / length;
        const ny = (a[0] - b[0]) / length;
        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;
        const ahead = isInside(contours, mx + nx * 0.004, my + ny * 0.004);
        const behind = isInside(contours, mx - nx * 0.004, my - ny * 0.004);
        const flip = ahead ? -1 : 1;
        // Filled on both sides: a seam between overlapping contours.
        const seam = ahead && behind;
        return { a, b, length, nx: nx * flip, ny: ny * flip, seam };
      }),
    )
    .filter((wall) => !wall.seam);
  const perimeter = walls.reduce((sum, wall) => sum + wall.length, 0);

  const alongOutline = (fraction: number) => {
    let d = fraction * perimeter;
    let k = 0;
    while (k < walls.length - 1 && d > walls[k].length) d -= walls[k++].length;
    const { a, b, length, nx, ny } = walls[k];
    const t = d / length;
    return {
      x: a[0] + (b[0] - a[0]) * t,
      y: a[1] + (b[1] - a[1]) * t,
      nx,
      ny,
    };
  };

  return Array.from({ length: count }, (_, i): SurfacePoint => {
    const share = i / count;
    const front = i % 2 ? 1 : -1;
    if (share < EDGE_SHARE) {
      const p = alongOutline(share / EDGE_SHARE);
      const q = Math.SQRT1_2;
      return {
        x: p.x,
        y: p.y,
        z: front * DEPTH,
        nx: p.nx * q,
        ny: p.ny * q,
        nz: front * q,
        kind: EDGE,
      };
    }
    if (share < SIDE_SHARE) {
      const z = (Math.random() * 2 - 1) * DEPTH;
      return { ...alongOutline(Math.random()), z, nz: 0, kind: SIDE };
    }
    if (spheres.length > 0 && share < BINDU_SHARE) {
      const [cx, cy] = spheres[i % spheres.length];
      const nz = Math.random() * 2 - 1;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - nz * nz);
      const nx = Math.cos(angle) * r;
      const ny = Math.sin(angle) * r;
      return {
        x: cx + nx * BINDU,
        y: cy + ny * BINDU,
        z: nz * BINDU,
        nx,
        ny,
        nz,
        kind: r > 0.8 ? EDGE : FACE,
      };
    }
    for (;;) {
      const x = Math.random() * 2.2 - 1.1;
      const y = Math.random() * 2.2 - 1.1;
      if (isInside(contours, x, y)) {
        return {
          x,
          y,
          z: front * DEPTH,
          nx: 0,
          ny: 0,
          nz: front,
          kind: FACE,
        };
      }
    }
  });
}
