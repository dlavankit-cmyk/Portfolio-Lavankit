import { useEffect, useRef } from "react";
import type { DitherEngine } from "../intro/dither/engine";
import type { PlanetKind } from "../intro/dither/objects";

/**
 * A dithered planet using the loader's renderer, embedded inline with a softer
 * palette. The canvas is transparent and fills its parent; `fast` eases the
 * rotation up (card hover). Rendering pauses while it is off screen.
 */
export function PlanetCanvas({
  planet,
  fast = false,
  className = "",
}: {
  planet: PlanetKind;
  fast?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DitherEngine | null>(null);
  const fastRef = useRef(fast);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let inView = false;
    let pending = false;
    let resize: ResizeObserver | undefined;
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (engineRef.current) {
        engineRef.current.setActive(inView && !document.hidden);
      } else if (inView && !pending) {
        pending = true;
        import("../intro/dither/engine").then(({ DitherEngine }) => {
          if (disposed) return;
          const engine = new DitherEngine(canvas, { object: planet, soft: true });
          engineRef.current = engine;
          engine.setSpeed(fastRef.current ? 2.6 : 1);
          engine.start();
          engine.setActive(inView && !document.hidden);
          resize = new ResizeObserver(() => engine.resize());
          resize.observe(canvas);
        }).catch(() => { /* A missing WebGL context must not break the page. */ });
      }
    }, { rootMargin: "230px" });
    visibility.observe(canvas);
    const onVisibility = () => engineRef.current?.setActive(inView && !document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      resize?.disconnect();
      visibility.disconnect();
      engineRef.current?.dispose();
      engineRef.current = null;
    };
    // The planet is fixed per card; the engine is created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fastRef.current = fast;
    engineRef.current?.setSpeed(fast ? 2.6 : 1);
  }, [fast]);

  return <canvas ref={canvasRef} aria-hidden className={`block size-full ${className}`} />;
}
