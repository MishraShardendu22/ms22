import { BINDUS, OM, type SurfacePoint, SWASTIK, sampleSolid } from "./shapes";
import {
  BURST,
  clamp01,
  ease,
  OM_DONE,
  SWASTIK_DONE,
  scrollTarget,
} from "./timeline";

type Rgb = [number, number, number];

interface Particle {
  swastik: SurfacePoint;
  om: SurfacePoint;
  /** Resting place in the loose cloud, as fractions of the screen and a depth. */
  cloud: [number, number, number];
  /** Resting place in the tunnel the viewer flies through. */
  tunnel: [number, number, number];
  delay: number;
  flip: number;
  size: number;
  phase: number;
}

/** Viewer distance; smaller means stronger perspective. */
const EYE = 4.2;
const FLIGHT = 7;
const SWIRL = 1.1;
/** How quickly the particles catch up with the scroll. */
const FOLLOW = 5;
/** Spread of departure points while the swastik builds. */
const STAGGER = 0.3;
const PUSH_RADIUS = 90;
const MAX_DOT = 7;
const LEVELS = 8;
/** Most a particle may stand out from the ground, so page text stays readable. */
const STRENGTH = 0.48;

const GROUND: Rgb = [14, 12, 10];
const GROUND_BURST: Rgb = [28, 12, 10];
const GROUND_OM: Rgb = [18, 10, 10];
// Vermilion for the swastik, gold for the Om, each in SIDE, FACE, EDGE order.
const PIGMENTS: Rgb[] = [
  [176, 62, 24],
  [226, 88, 40],
  [240, 150, 74],
  [150, 92, 34],
  [217, 165, 91],
  [243, 224, 180],
];
const KINDS = PIGMENTS.length;

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * k),
  Math.round(a[1] + (b[1] - a[1]) * k),
  Math.round(a[2] + (b[2] - a[2]) * k),
];

const rotation = (yaw: number, pitch: number) => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return [c, 0, s, s * sp, cp, -c * sp, -s * cp, sp, c * cp];
};

const createParticles = (count: number): Particle[] => {
  const swastik = sampleSolid(SWASTIK, count, BINDUS);
  const om = sampleSolid(OM, count);
  return swastik.map((point, i) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.35 + Math.random() * 3;
    return {
      swastik: point,
      om: om[i],
      cloud: [
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 5.5 - 3.2,
      ],
      tunnel: [
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        Math.random() * 11 - 9,
      ],
      delay: Math.random(),
      flip: 0.3 + Math.random() * 0.3,
      size: 0.7 + Math.random(),
      phase: Math.random() * Math.PI * 2,
    };
  });
};

/** Runs the background on `canvas` until the returned function is called. */
export function startParticles(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wide = window.matchMedia("(min-width: 48rem)");
  const particles = createParticles(wide.matches ? 7000 : 3500);
  const buckets: number[][] = Array.from({ length: LEVELS * KINDS }, () => []);
  const pointer = { x: 0, y: 0, over: false, force: 0, leanX: 0, leanY: 0 };

  let width = 0;
  let height = 0;
  let scrollable = 0;
  let time = 0;
  let last = 0;
  let built = 0;
  let request = 0;
  let skipped = false;

  const draw = () => {
    const calm = reduced.matches;
    const build = clamp01(built / SWASTIK_DONE);
    const morph = clamp01((built - BURST) / (OM_DONE - BURST));
    // The nav dock takes 76px from md up, so the content centre is 38px right.
    const cx = width / 2 + (wide.matches ? 38 : 0);
    const cy = height / 2;
    const radius = Math.min(width * 0.38, height * 0.36);
    const grain = Math.min(1.8, Math.max(1, radius / 170));
    const yaw =
      pointer.leanX * 1.4 +
      (calm ? -0.4 : Math.sin(time * 0.5) * 0.4) +
      (calm ? 0 : ease(morph) * Math.PI * 2);
    const pitch =
      -pointer.leanY + (calm ? 0.18 : Math.sin(time * 0.37 + 1) * 0.16);
    const m = rotation(yaw, pitch);
    // The loose cloud turns only slightly, so it always covers the screen.
    const g = rotation(Math.sin(yaw) * 0.25, pitch * 0.25);
    const spanX = (width / radius) * 0.85;
    const spanY = (height / radius) * 0.85;

    for (const bucket of buckets) bucket.length = 0;
    for (const p of particles) {
      // How whole the current shape is: the swastik first, then the Om.
      let whole: number;
      let shape = p.swastik;
      let inTunnel = false;
      if (morph > 0) {
        const q = clamp01(morph * 1.3 - p.delay * 0.3);
        inTunnel = q > 0 && !calm;
        if (q > 0.5) {
          shape = p.om;
          whole = ease((q - 0.5) * 2);
        } else {
          whole = 1 - ease(q * 2);
        }
      } else {
        whole = ease(clamp01(build * (1 + STAGGER) - p.delay * STAGGER));
      }

      const tx = m[0] * shape.x + m[2] * shape.z;
      const ty = m[3] * shape.x + m[4] * shape.y + m[5] * shape.z;
      const tz = m[6] * shape.x + m[7] * shape.y + m[8] * shape.z;
      let x = tx;
      let y = ty;
      let z = tz;
      if (whole < 1) {
        let [ux, uy, uz] = p.tunnel;
        if (inTunnel) {
          uz += morph * FLIGHT;
        } else {
          uz = p.cloud[2];
          ux = (p.cloud[0] * spanX * (EYE - uz)) / EYE;
          uy = (p.cloud[1] * spanY * (EYE - uz)) / EYE;
        }
        const k = 1 - whole;
        const dx = (g[0] * ux + g[2] * uz - tx) * k;
        const dy = (g[3] * ux + g[4] * uy + g[5] * uz - ty) * k;
        const dz = (g[6] * ux + g[7] * uy + g[8] * uz - tz) * k;
        const swirl = calm ? 0 : Math.sin(Math.PI * whole) * SWIRL;
        const c = Math.cos(swirl);
        const s = Math.sin(swirl);
        x += dx * c - dy * s;
        y += dx * s + dy * c;
        z += dz;
      }
      // Particles that have flown past the viewer are behind the screen.
      if (EYE - z < 0.25) continue;

      const scale = EYE / (EYE - z);
      const drift = 3 - 2.4 * whole;
      let px = cx + x * radius * scale + Math.sin(time * 1.1 + p.phase) * drift;
      let py = cy + y * radius * scale + Math.cos(time * 0.9 + p.phase) * drift;
      if (pointer.force > 0.01) {
        const ox = px - pointer.x;
        const oy = py - pointer.y;
        const distance = Math.hypot(ox, oy) || 1;
        if (distance < PUSH_RADIUS) {
          const push =
            ((1 - distance / PUSH_RADIUS) ** 2 *
              PUSH_RADIUS *
              0.35 *
              pointer.force) /
            distance;
          px += ox * push;
          py += oy * push;
        }
      }

      const size = Math.min(MAX_DOT, p.size * scale * grain);
      if (px < -size || px > width + size || py < -size || py > height + size) {
        continue;
      }
      const facing = m[6] * shape.nx + m[7] * shape.ny + m[8] * shape.nz;
      const loose = 0.55 + z * 0.13;
      const firm = 0.42 + facing * 0.48 + z * 0.12;
      const light = Math.min(
        0.999,
        Math.max(0, loose + (firm - loose) * whole),
      );
      const kind = shape.kind + (morph > p.flip ? 3 : 0);
      buckets[Math.floor(light * LEVELS) * KINDS + kind].push(px, py, size);
    }

    const ground =
      morph < 0.5
        ? mix(GROUND, GROUND_BURST, clamp01(morph * 2.5))
        : mix(GROUND_BURST, GROUND_OM, clamp01((morph - 0.5) * 2.5));
    ctx.fillStyle = `rgb(${ground})`;
    ctx.fillRect(0, 0, width, height);
    buckets.forEach((bucket, i) => {
      if (bucket.length === 0) return;
      const level = Math.floor(i / KINDS) / (LEVELS - 1);
      const strength = STRENGTH * (0.2 + 0.8 * level);
      ctx.fillStyle = `rgb(${mix(ground, PIGMENTS[i % KINDS], strength)})`;
      ctx.beginPath();
      for (let j = 0; j < bucket.length; j += 3) {
        ctx.moveTo(bucket[j] + bucket[j + 2], bucket[j + 1]);
        ctx.arc(bucket[j], bucket[j + 1], bucket[j + 2], 0, Math.PI * 2);
      }
      ctx.fill();
    });
  };

  const measure = () => {
    scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) {
      return;
    }
    width = w;
    height = h;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  };

  const target = () => scrollTarget(window.scrollY, scrollable, height);

  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const goal = target();
    if (reduced.matches) {
      if (Math.abs(goal - built) < 1e-4) return;
      built = goal;
      draw();
      return;
    }
    // At rest only the slow sway is left, so every second frame is enough.
    const resting = Math.abs(goal - built) < 0.001 && pointer.force < 0.01;
    if (resting && !skipped) {
      skipped = true;
      return;
    }
    skipped = false;

    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    built += (goal - built) * (1 - Math.exp(-FOLLOW * dt));
    const lean = 1 - Math.exp(-4 * dt);
    const aimX = pointer.over ? pointer.x / width - 0.5 : 0;
    const aimY = pointer.over ? pointer.y / height - 0.5 : 0;
    pointer.leanX += (aimX * 0.4 - pointer.leanX) * lean;
    pointer.leanY += (aimY * 0.4 - pointer.leanY) * lean;
    pointer.force +=
      ((pointer.over ? 1 : 0) - pointer.force) * (1 - Math.exp(-10 * dt));
    draw();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || reduced.matches) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.over = true;
  };
  const onPointerLeave = () => {
    pointer.over = false;
  };

  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  observer.observe(canvas);
  measure();
  built = reduced.matches ? target() : 0;
  draw();
  last = performance.now();
  request = requestAnimationFrame(frame);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  return () => {
    cancelAnimationFrame(request);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave,
    );
  };
}
