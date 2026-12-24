"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Site-wide background. As the page scrolls, loose particles gather into a
 * Hindu swastik, burst apart and gather again as an Om. The engine loads after
 * the first paint so it does not delay page content. The review page stays
 * plain: the posts there are what the eye should be on.
 */
export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plain = usePathname() === "/review";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || plain) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("./engine").then(({ startParticles }) => {
      if (!cancelled) stop = startParticles(canvas);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [plain]);

  if (plain) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-0 h-lvh pointer-events-none bg-bg-000"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
