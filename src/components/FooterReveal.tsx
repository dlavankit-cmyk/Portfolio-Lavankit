import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { subscribePageScroll } from "../smoothScroll";
import { SiteFooter } from "./SiteFooter";
import "./footer-reveal.css";

// Tunable transition values. Setting EDGE_GLOW to "transparent" disables the glow.
export const FOOTER_REVEAL = {
  RX_DESKTOP: "95vw",
  RX_MOBILE: "140vw",
  RY_START_VH: 170,
  RY_END_VH: 0,
  SOLID_START: 55,
  SOLID_END: 80,
  SPACER_VH: 110,
  LERP: 0.085,
  EDGE_GLOW: "color-mix(in srgb, var(--accent) 35%, transparent)",
};
export const easeReveal = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

export function FooterReveal({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null),
    main = useRef<HTMLDivElement>(null),
    spacer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapper.current!,
      layer = main.current!,
      tail = spacer.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let wrapperTop = 0;
    let start = 0,
      distance = 1,
      scroll = window.scrollY,
      target = 0,
      current = 0,
      frame = 0,
      last = 0;
    const write = (p: number) => {
      const eased = easeReveal(p);
      el.style.setProperty("--p", String(eased));
      el.style.setProperty("--mask-y", `${scroll - wrapperTop}px`);
      el.style.setProperty(
        "--ry",
        `${FOOTER_REVEAL.RY_START_VH + (FOOTER_REVEAL.RY_END_VH - FOOTER_REVEAL.RY_START_VH) * eased}vh`,
      );
      el.style.setProperty(
        "--solid",
        `${FOOTER_REVEAL.SOLID_START + (FOOTER_REVEAL.SOLID_END - FOOTER_REVEAL.SOLID_START) * eased}%`,
      );
    };
    const tick = (time: number) => {
      const dt = Math.min(4, last ? (time - last) / 16.67 : 1);
      last = time;
      current = reduced.matches
        ? target
        : current + (target - current) * (1 - Math.pow(1 - FOOTER_REVEAL.LERP, dt));
      if (Math.abs(current - target) < 0.0001) current = target;
      write(current);
      if (current !== target) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        last = 0;
      }
    };
    const wake = () => {
      target = Math.max(0, Math.min(1, (scroll - start) / distance));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      scroll = window.scrollY;
      const viewport = window.innerHeight;
      // Geometry is cached here, never read in the animation loop.
      wrapperTop = el.getBoundingClientRect().top + scroll;
      start = tail.getBoundingClientRect().top + scroll - viewport;
      distance = tail.getBoundingClientRect().height;

      wake();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    observer.observe(tail);
    const unsubscribe = subscribePageScroll((value) => {
      scroll = value;
      wake();
    });
    window.addEventListener("resize", measure);
    reduced.addEventListener("change", wake);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      unsubscribe();
      window.removeEventListener("resize", measure);
      reduced.removeEventListener("change", wake);
    };
  }, []);
  const style = {
    "--rx-desktop": FOOTER_REVEAL.RX_DESKTOP,
    "--rx-mobile": FOOTER_REVEAL.RX_MOBILE,
    "--ry": `${FOOTER_REVEAL.RY_START_VH}vh`,
    "--solid": `${FOOTER_REVEAL.SOLID_START}%`,
    "--reveal-spacer": `${FOOTER_REVEAL.SPACER_VH}vh`,
    "--p": 0,
    "--edge-glow": FOOTER_REVEAL.EDGE_GLOW,
  } as CSSProperties;
  return (
    <div ref={wrapper} className="footer-reveal" style={style}>
      <SiteFooter />
      <div className="footer-reveal-edge" aria-hidden="true" />
      <div className="footer-reveal-cover" aria-hidden="true" />
      <div ref={main} className="footer-reveal-main">
        {children}
      </div>
      <div ref={spacer} className="footer-reveal-spacer" aria-hidden="true" />
    </div>
  );
}
