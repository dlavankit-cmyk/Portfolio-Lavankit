import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { subscribePageScroll } from "../smoothScroll";
import { SiteFooter } from "./SiteFooter";
import "./footer-reveal.css";

// Once the empty end screen fills the viewport, the reveal finishes without
// requiring further wheel input. Scrolling back above it reverses the reveal.
export const FOOTER_REVEAL = {
  RX_DESKTOP: "53vw",
  RX_MOBILE: "85vw",
  RY_START_VH: 125,
  DURATION_MS: 2400,
  REVERSE_MS: 650,
  TRIGGER_TOLERANCE_PX: 2,
  EDGE_GLOW: "rgba(52,80,43,.55)",
};
export const easeOutQuad = (p: number) => 1 - (1 - p) * (1 - p);
export function FooterReveal({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null),
    main = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapper.current!,
      content = main.current!,
      scene = stage.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let trigger = Infinity,
      scroll = window.scrollY,
      current = 0,
      target = 0,
      from = 0,
      started = 0,
      frame = 0,
      disposed = false;
    const write = (p: number) => {
      el.style.setProperty("--p", String(p));
      el.style.setProperty("--ry", `${FOOTER_REVEAL.RY_START_VH * (1 - easeOutQuad(p))}vh`);
      // Explicit endpoints avoid animation-fill/compositing differences in Safari.
      el.dataset.complete = String(p === 1);
      el.dataset.active = String(p > 0 || target === 1);
      el.dataset.revealing = String(target === 1);
      const footer = el.querySelector<HTMLElement>(".site-footer");
      if (footer) footer.inert = p < 0.85;
    };
    const tick = (time: number) => {
      if (!started) started = time;
      const duration = target === 1 ? FOOTER_REVEAL.DURATION_MS : FOOTER_REVEAL.REVERSE_MS;
      const elapsed = reduced.matches ? 1 : Math.min(1, (time - started) / duration);
      const eased =
        elapsed < 0.5 ? 4 * elapsed * elapsed * elapsed : 1 - Math.pow(-2 * elapsed + 2, 3) / 2;
      current = elapsed === 1 ? target : from + (target - from) * eased;
      write(current);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        started = 0;
      }
    };
    const update = () => {
      const next = scroll >= trigger - FOOTER_REVEAL.TRIGGER_TOLERANCE_PX ? 1 : 0;
      if (next === target) return;
      target = next;
      from = current;
      started = 0;
      el.dataset.revealing = String(target === 1);
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      if (disposed) return;
      scroll = window.scrollY;
      trigger = scene.getBoundingClientRect().top + scroll;
      // Clamp to the real document end, including dynamic mobile viewport rounding.
      trigger = Math.min(
        trigger,
        Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      );
      update();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    observer.observe(scene);
    const unsubscribe = subscribePageScroll((value) => {
      scroll = value;
      update();
    });
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    window.addEventListener("load", measure, true);
    reduced.addEventListener("change", measure);
    document.fonts?.ready.then(measure);
    write(0);
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      unsubscribe();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      window.removeEventListener("load", measure, true);
      reduced.removeEventListener("change", measure);
    };
  }, []);
  const style = {
    "--rx-desktop": FOOTER_REVEAL.RX_DESKTOP,
    "--rx-mobile": FOOTER_REVEAL.RX_MOBILE,
    "--ry": `${FOOTER_REVEAL.RY_START_VH}vh`,
    "--p": 0,
    "--edge-glow": FOOTER_REVEAL.EDGE_GLOW,
  } as CSSProperties;
  return (
    <div
      ref={wrapper}
      className="footer-reveal"
      style={style}
      data-complete="false"
      data-revealing="false"
    >
      <SiteFooter />
      <div ref={main} className="footer-reveal-main">
        {children}
      </div>
      <div ref={stage} className="footer-reveal-stage" aria-hidden="true">
        <div className="footer-reveal-edge" />
        <div className="footer-reveal-surface" />
      </div>
    </div>
  );
}
