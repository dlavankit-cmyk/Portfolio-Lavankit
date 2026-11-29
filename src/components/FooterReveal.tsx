import { useEffect, useRef, type ReactNode } from "react";
import { subscribePageScroll } from "../smoothScroll";
import { SiteFooter } from "./SiteFooter";
import "./footer-reveal.css";

export const FEATHER = [
  [0, 1],
  [0.2, 0.82],
  [0.4, 0.5],
  [0.6, 0.2],
  [0.85, 0.05],
  [1, 0],
];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Literal port of the supplied reference's mask geometry and timing.
export function revealFrame(p: number, W: number, VH: number) {
  const rx = W * (W < 768 ? 0.85 : 0.53);
  const ry = p >= 1 ? 0 : Math.max(0.5, 3.5 * VH * Math.exp(-5.5 * p) * (1 - smooth(0.9, 1, p)));
  const s = 1 - 0.75 * smooth(0, 0.2, p);
  const pos = (f: number) => ((s + (1 - s) * f) * 100).toFixed(2) + "%";
  const mask =
    `radial-gradient(ellipse ${rx}px ${ry}px at 50% 0px,#000 0%,` +
    FEATHER.map(([f, a]) => `rgba(0,0,0,${a}) ${pos(f)}`).join(",") +
    ")";
  return {
    mask: p <= 0 ? "none" : mask,
    glow: `radial-gradient(ellipse ${rx}px ${ry}px at 50% 0px,transparent ${pos(0.1)},rgba(52,80,43,.55) ${pos(0.45)},rgba(52,80,43,.18) ${pos(0.75)},transparent 100%)`,
    glowOpacity: smooth(0, 0.08, p) * (1 - smooth(0.85, 1, p)),
    opacity: smooth(0.35, 0.85, p),
    translate: (1 - smooth(0.2, 0.9, p)) * 6,
    rx,
    ry,
  };
}
export function FooterReveal({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null),
    mainRef = useRef<HTMLDivElement>(null),
    spacerRef = useRef<HTMLDivElement>(null),
    glowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = trackRef.current!,
      main = mainRef.current!,
      spacer = spacerRef.current!,
      glow = glowRef.current!;
    const footer = track.parentElement!.querySelector<HTMLElement>("#reveal-footer")!,
      footerInner = footer.querySelector<HTMLElement>("#reveal-footer-inner")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let VH = 1,
      W = 1,
      S = 1,
      pinStart = 0,
      target = 0,
      cur = 0,
      raf = 0,
      scroll = window.scrollY,
      disposed = false;
    const render = (p: number) => {
      const f = revealFrame(p, W, VH);
      main.style.webkitMaskImage = main.style.maskImage = reduced.matches ? "none" : f.mask;
      if (reduced.matches) main.style.opacity = String(1 - p);
      else main.style.removeProperty("opacity");
      glow.style.background = f.glow;
      glow.style.opacity = reduced.matches ? "0" : String(f.glowOpacity);
      footer.style.visibility = p > 0 ? "visible" : "hidden";
      footer.style.pointerEvents = p > 0.6 ? "auto" : "none";
      footer.inert = p <= 0.6;
      footerInner.style.opacity = String(f.opacity);
      footerInner.style.transform = reduced.matches ? "none" : `translate3d(0,${f.translate}vh,0)`;
      main.style.visibility = p >= 1 ? "hidden" : "visible";
      main.style.pointerEvents = p >= 1 ? "none" : "auto";
    };
    const tick = () => {
      cur += (target - cur) * 0.085;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      render(cur);
      raf = cur !== target ? requestAnimationFrame(tick) : 0;
    };
    const onScroll = () => {
      target = clamp((scroll - pinStart) / S);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const measure = () => {
      if (disposed) return;
      VH = innerHeight;
      W = innerWidth;
      S = VH;
      scroll = window.scrollY;
      spacer.style.height = S + "px";
      main.style.top = Math.min(0, VH - main.offsetHeight) + "px";
      pinStart = track.getBoundingClientRect().top + scroll + main.offsetHeight - VH;
      main.style.webkitMaskSize = main.style.maskSize = `100% ${VH}px`;
      main.style.webkitMaskRepeat = main.style.maskRepeat = "no-repeat";
      main.style.webkitMaskPosition = main.style.maskPosition = "0 100%";
      render(cur);
      onScroll();
    };
    main.style.willChange = "mask-image";
    glow.style.willChange = "background, opacity";
    const unsubscribe = subscribePageScroll((value) => {
      scroll = value;
      onScroll();
    });
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure, true);
    reduced.addEventListener("change", measure);
    document.fonts?.ready.then(measure);
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      unsubscribe();
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure, true);
      reduced.removeEventListener("change", measure);
    };
  }, []);
  return (
    <div className="reveal-root">
      <SiteFooter />
      <div id="reveal-glow" ref={glowRef} aria-hidden="true" />
      <div id="reveal-track" ref={trackRef}>
        <div id="reveal-main" ref={mainRef}>
          {children}
        </div>
        <div id="reveal-spacer" ref={spacerRef} aria-hidden="true" />
      </div>
    </div>
  );
}
