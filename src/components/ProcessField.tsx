import { useEffect, useRef } from "react";
import type { ModeId } from "../content/processData";

/** Deterministic halftone points; spring toward new shapes instead of allocating per frame. */
export function ProcessField({ mode, belief = -1 }: { mode: ModeId; belief?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ mode, belief });
  state.current = { mode, belief };
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const count = window.innerWidth < 640 ? 800 : 1800;
    const points = Array.from({ length: count }, (_, i) => ({
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      a: (((i * 137.508) % 360) * Math.PI) / 180,
      u: ((i * 73) % count) / count,
      v: ((i * 317) % count) / count,
    }));
    let width = 1,
      height = 1,
      frame = 0,
      last = 0;
    const pointer = { x: -1000, y: -1000 };
    const resize = new ResizeObserver(([e]) => {
      width = e.contentRect.width;
      height = e.contentRect.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    resize.observe(canvas);
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const leave = () => {
      pointer.x = -1000;
      pointer.y = -1000;
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    const draw = (time: number) => {
      const dt = Math.min(2, last ? (time - last) / 16.67 : 1);
      last = time;
      const t = reduce.matches ? 0 : time / 1000;
      const { mode: m, belief: b } = state.current;
      const dark = document.documentElement.classList.contains("dark");
      const mint = getComputedStyle(canvas).getPropertyValue("--cursor-green").trim() || "#19553c";
      ctx.clearRect(0, 0, width, height);
      points.forEach((p, i) => {
        let x = 0.5,
          y = 0.5;
        const a = p.a,
          u = p.u,
          v = p.v;
        if (b >= 0 || m === "test") {
          const wobble =
            b >= 0
              ? 0.008 * Math.sin(t)
              : 0.025 * Math.sin(a * 5 + t * 2) * Math.exp(-((t % 5) / 2));
          const r = 0.22 + v * 0.065 + wobble;
          x += Math.cos(a) * r + (b - 1.5) * 0.008;
          y += Math.sin(a) * r;
        } else if (m === "soak") {
          const r = 0.04 + u * 0.3;
          x += Math.cos(a + u * 7 + t * 0.07) * r;
          y += Math.sin(a + u * 7 + t * 0.07) * r;
        } else if (m === "dig") {
          y = 0.24 + u * 0.5;
          x += Math.cos(a) * (0.32 * (1 - u) + 0.01);
        } else if (m === "sideways") {
          if (i % 4 === 0) {
            x = 0.23 + u * 0.54;
            y = 0.5 - Math.sin(u * Math.PI) * 0.24 + v * 0.03;
          } else {
            x = (i % 2 ? 0.26 : 0.74) + Math.cos(a) * u * 0.12;
            y = 0.52 + Math.sin(a) * u * 0.2;
          }
        } else if (m === "ai") {
          x = 0.2 + ((i % 45) / 44) * 0.6;
          y = 0.2 + (Math.floor(i / 45) / Math.ceil(count / 45)) * 0.6;
        } else {
          const block = i % 6;
          x = 0.24 + (block % 3) * 0.2 + (u - 0.5) * 0.14;
          y = 0.34 + Math.floor(block / 3) * 0.3 + (v - 0.5) * 0.2;
          if (!reduce.matches) {
            x += Math.sin(t * 2 + block) * 0.013;
            y += Math.cos(t * 3 + block) * 0.012;
          }
        }
        let tx = x * width,
          ty = y * height;
        if (!reduce.matches) {
          const dx = tx - pointer.x,
            dy = ty - pointer.y,
            dist = Math.hypot(dx, dy);
          if (dist < 80 && dist > 0) {
            tx += (dx / dist) * 12 * (1 - dist / 80);
            ty += (dy / dist) * 12 * (1 - dist / 80);
          }
          p.vx = (p.vx + (tx - p.x) * 0.065 * dt) * Math.pow(0.65, dt);
          p.vy = (p.vy + (ty - p.y) * 0.065 * dt) * Math.pow(0.65, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        } else {
          p.x = tx;
          p.y = ty;
        }
        const bright = m === "ai" ? 0.25 + 0.55 * Math.max(0, Math.cos(x * 8 - t * 2)) : 0.32;
        ctx.globalAlpha =
          m === "prototype" && !reduce.matches
            ? 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3 + (i % 6)))
            : bright;
        ctx.fillStyle = i === 0 ? mint : dark ? "#e8e8e8" : "#707070";
        ctx.beginPath();
        ctx.arc(p.x, p.y, i === 0 ? 2 : 0.7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    const visibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={ref} className="process-dots" aria-hidden="true" />;
}
