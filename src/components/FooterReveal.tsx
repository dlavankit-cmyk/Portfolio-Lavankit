import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { subscribePageScroll } from "../smoothScroll";
import { SiteFooter } from "./SiteFooter";
import "./footer-reveal.css";

// The reference uses a narrow, viewport-aligned ellipse with a long soft tail.
export const FOOTER_REVEAL = {
  RX_DESKTOP: "53vw",
  RX_MOBILE: "85vw",
  RY_START_VH: 125,
  SPACER_VH: 110,
  LERP: 0.085,
  SNAP: 0.001,
  EDGE_GLOW: "rgba(52,80,43,.55)",
};
export const easeOutQuad = (p: number) => 1 - (1 - p) * (1 - p);
export function revealProgress(scroll: number, pinStart: number, maxScroll: number) {
  const raw = Math.max(0, Math.min(1, (scroll - pinStart) / Math.max(1, maxScroll - pinStart)));
  return raw < FOOTER_REVEAL.SNAP ? 0 : raw > 1 - FOOTER_REVEAL.SNAP ? 1 : raw;
}
export function FooterReveal({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null),
    main = useRef<HTMLDivElement>(null),
    spacer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapper.current!,
      layer = main.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pinStart = 0,
      maxScroll = 1,
      scroll = window.scrollY,
      target = 0,
      current = 0,
      frame = 0,
      last = 0,
      disposed = false;
    const write = (p: number) => {
      el.style.setProperty("--p", String(p));
      el.style.setProperty("--ry", `${FOOTER_REVEAL.RY_START_VH * (1 - easeOutQuad(p))}vh`);
    };
    const tick = (time: number) => {
      const dt = Math.min(4, last ? (time - last) / 16.67 : 1);
      last = time;
      current = reduced.matches
        ? target
        : current + (target - current) * (1 - Math.pow(1 - FOOTER_REVEAL.LERP, dt));
      if (Math.abs(current - target) < FOOTER_REVEAL.SNAP) current = target;
      write(current);
      if (current !== target) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        last = 0;
      }
    };
    const wake = () => {
      target = revealProgress(scroll, pinStart, maxScroll);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      if (disposed) return;
      scroll = window.scrollY;
      const viewport = window.innerHeight,
        top = el.getBoundingClientRect().top + scroll,
        height = layer.getBoundingClientRect().height;
      pinStart = top + Math.max(0, height - viewport);
      maxScroll = Math.max(pinStart + 1, document.documentElement.scrollHeight - viewport);
      el.style.setProperty("--main-height", `${height}px`);
      el.style.setProperty("--pin-y", `${Math.max(0, height - viewport)}px`);
      wake();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    observer.observe(spacer.current!);
    observer.observe(document.documentElement);
    const unsubscribe = subscribePageScroll((value) => {
      scroll = value;
      wake();
    });
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    window.addEventListener("load", measure, true);
    reduced.addEventListener("change", wake);
    document.fonts?.ready.then(measure);
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      unsubscribe();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      window.removeEventListener("load", measure, true);
      reduced.removeEventListener("change", wake);
    };
  }, []);
  const style = {
    "--rx-desktop": FOOTER_REVEAL.RX_DESKTOP,
    "--rx-mobile": FOOTER_REVEAL.RX_MOBILE,
    "--ry": `${FOOTER_REVEAL.RY_START_VH}vh`,
    "--reveal-spacer": `${FOOTER_REVEAL.SPACER_VH}vh`,
    "--p": 0,
    "--edge-glow": FOOTER_REVEAL.EDGE_GLOW,
  } as CSSProperties;
  return (
    <div ref={wrapper} className="footer-reveal" style={style}>
      <SiteFooter />
      <div className="footer-reveal-edge" aria-hidden="true" />
      <div ref={main} className="footer-reveal-main">
        {children}
      </div>
      <div ref={spacer} className="footer-reveal-spacer" aria-hidden="true" />
    </div>
  );
}
