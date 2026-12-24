import { ATTRIBUTES, FRAGMENT_SHADER, STRIDE, VERTEX_SHADER } from "./shaders";
import { BINDUS, OM, SWASTIK, sampleSolid } from "./shapes";
import {
  BURST,
  clamp01,
  ease,
  OM_DONE,
  SWASTIK_DONE,
  scrollTarget,
} from "./timeline";

type Rgb = [number, number, number];

/** How quickly the particles catch up with the scroll. */
const FOLLOW = 14;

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

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Yaw then pitch, as a column-major matrix. */
const rotation = (yaw: number, pitch: number) => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return [c, s * sp, -s * cp, 0, cp, sp, s, -c * sp, c * cp];
};

const createParticles = (count: number): Float32Array => {
  const swastik = sampleSolid(SWASTIK, count, BINDUS);
  const om = sampleSolid(OM, count);
  const data = new Float32Array(count * STRIDE);
  swastik.forEach((a, i) => {
    const b = om[i];
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.35 + Math.random() * 3;
    // Same order as ATTRIBUTES.
    data.set(
      [
        ...[a.x, a.y, a.z, a.kind, a.nx, a.ny, a.nz],
        ...[b.x, b.y, b.z, b.kind, b.nx, b.ny, b.nz],
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 5.5 - 3.2,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        Math.random() * 11 - 9,
        Math.random(),
        0.3 + Math.random() * 0.3,
        0.7 + Math.random(),
        Math.random() * Math.PI * 2,
      ],
      i * STRIDE,
    );
  });
  return data;
};

const createProgram = (gl: WebGLRenderingContext): WebGLProgram | null => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) {
    console.error("Particle background:", gl.getProgramInfoLog(program));
  }
  return null;
};

/**
 * Runs the background on `canvas` until the returned function is called.
 * Without WebGL the canvas stays empty and the plain page ground shows.
 */
export function startParticles(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return () => {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wide = window.matchMedia("(min-width: 48rem)");
  const count = wide.matches ? 7000 : 3500;
  const particles = createParticles(count);
  const pointer = { x: 0, y: 0, over: false, force: 0, leanX: 0, leanY: 0 };

  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let ready = false;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let scrollable = 0;
  let time = 0;
  let last = 0;
  let built = 0;
  let request = 0;

  const setUp = () => {
    const program = createProgram(gl);
    ready = program !== null;
    if (!program) return;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a React hook
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, particles, gl.STATIC_DRAW);
    let offset = 0;
    for (const [name, size] of ATTRIBUTES) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(
        location,
        size,
        gl.FLOAT,
        false,
        STRIDE * 4,
        offset * 4,
      );
      offset += size;
    }
    uniforms = Object.fromEntries(
      [
        "uScreen",
        "uCenter",
        "uRadius",
        "uRatio",
        "uTime",
        "uBuild",
        "uMorph",
        "uCalm",
        "uPointer",
        "uTurn",
        "uCloudTurn",
        "uGround",
        "uPigments",
      ].map((name) => [name, gl.getUniformLocation(program, name)]),
    );
    gl.uniform3fv(
      uniforms.uPigments,
      PIGMENTS.flat().map((v) => v / 255),
    );
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  };

  const draw = () => {
    if (!ready || width === 0) return;
    const calm = reduced.matches;
    const morph = clamp01((built - BURST) / (OM_DONE - BURST));
    const yaw =
      pointer.leanX * 1.4 +
      (calm ? -0.4 : Math.sin(time * 0.5) * 0.4) +
      (calm ? 0 : ease(morph) * Math.PI * 2);
    const pitch =
      -pointer.leanY + (calm ? 0.18 : Math.sin(time * 0.37 + 1) * 0.16);
    const ground = (
      morph < 0.5
        ? mix(GROUND, GROUND_BURST, clamp01(morph * 2.5))
        : mix(GROUND_BURST, GROUND_OM, clamp01((morph - 0.5) * 2.5))
    ).map((v) => v / 255);

    gl.uniform2f(uniforms.uScreen, width, height);
    // The nav dock takes 76px from md up, so the content centre is 38px right.
    gl.uniform2f(
      uniforms.uCenter,
      width / 2 + (wide.matches ? 38 : 0),
      height / 2,
    );
    gl.uniform1f(uniforms.uRadius, Math.min(width * 0.38, height * 0.36));
    gl.uniform1f(uniforms.uRatio, ratio);
    gl.uniform1f(uniforms.uTime, time);
    gl.uniform1f(uniforms.uBuild, clamp01(built / SWASTIK_DONE));
    gl.uniform1f(uniforms.uMorph, morph);
    gl.uniform1f(uniforms.uCalm, calm ? 1 : 0);
    gl.uniform3f(uniforms.uPointer, pointer.x, pointer.y, pointer.force);
    gl.uniformMatrix3fv(uniforms.uTurn, false, rotation(yaw, pitch));
    // The loose cloud turns only slightly, so it always covers the screen.
    gl.uniformMatrix3fv(
      uniforms.uCloudTurn,
      false,
      rotation(Math.sin(yaw) * 0.25, pitch * 0.25),
    );
    gl.uniform3fv(uniforms.uGround, ground);
    gl.clearColor(ground[0], ground[1], ground[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  const measure = () => {
    scrollable = document.documentElement.scrollHeight - window.innerHeight;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    draw();
  };

  // A dialog over the whole page locks its scroll, so the shape rests as on a
  // short page. The collection is live, so reading it every frame costs nothing.
  const dialogs = document.getElementsByTagName("dialog");
  const covered = () =>
    Array.from(dialogs).some((d) => d.open && "coversPage" in d.dataset);
  const target = () =>
    scrollTarget(window.scrollY, covered() ? 0 : scrollable, height);

  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const goal = target();
    if (reduced.matches) {
      if (Math.abs(goal - built) < 1e-4) return;
      built = goal;
      draw();
      return;
    }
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
  const onContextLost = (e: Event) => {
    // Without this the browser never gives the context back.
    e.preventDefault();
    ready = false;
  };
  const onContextRestored = () => {
    setUp();
    draw();
  };

  setUp();
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  observer.observe(canvas);
  measure();
  built = reduced.matches ? target() : 0;
  draw();
  last = performance.now();
  request = requestAnimationFrame(frame);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  return () => {
    cancelAnimationFrame(request);
    observer.disconnect();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave,
    );
  };
}
