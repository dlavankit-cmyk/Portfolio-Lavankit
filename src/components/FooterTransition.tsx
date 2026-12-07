import { useEffect, useRef, type ReactNode } from "react";
import { PageBackground } from "./PageBackground";
import { SiteFooter } from "./SiteFooter";
import { scrollToPosition, subscribePageScroll } from "../smoothScroll";
import { clamp, getTransitionBandImages, smoothStep } from "../transitionGradient";
import "./footer-transition.css";

const BAND_HEIGHT = 0.9,
  SMOOTHING = 0.06;
const AUTO_SCROLL_DURATION = 1.8;
export const ss = smoothStep;

/** A normal-flow gradient band: page, band, then footer. Nothing is pinned. */
export function FooterTransition({ children }: { children: ReactNode }) {
  const bandRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const band = bandRef.current!;
    const content = contentRef.current!;
    const light = band.querySelector<HTMLElement>(".tb-light")!;
    const glow = band.querySelector<HTMLElement>(".tb-glow")!;
    const footer = band.nextElementSibling as HTMLElement;
    const inner = footer.querySelector<HTMLElement>("#footer-inner")!;
    const images = getTransitionBandImages();
    light.style.webkitMaskImage = light.style.maskImage = `url(${images.light})`;
    glow.style.backgroundImage = `url(${images.glow})`;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const touch = matchMedia("(max-width: 767px), (pointer: coarse)");
    let viewportHeight = innerHeight, viewportWidth = innerWidth;
    let sx = 1,
      sy = 1,
      raf = 0,
      downTriggerScroll = Number.POSITIVE_INFINITY,
      testimonialLandingScroll = 0,
      footerLandingScroll = 0,
      upTriggerScroll = 0,
      previousScroll = window.scrollY,
      previousScrollAt = performance.now(),
      scrollVelocity = 0,
      programmaticScrollUntil = 0,
      atFooter = false,
      initialized = false,
      bandTop = 0,
      bandHeight = 1,
      nearFooter = false;
    const measure = () => {
      const scroll = window.scrollY;
      // CSS svh keeps the mobile band stable as Safari's browser bar expands.
      band.style.height = touch.matches ? "clamp(180px, 38svh, 320px)" : Math.round(innerHeight * BAND_HEIGHT) + "px";
      const bandRect = band.getBoundingClientRect();
      bandTop = bandRect.top + scroll;
      bandHeight = bandRect.height;
      const testimonials = document.getElementById("testimonials");
      const testimonialRect = testimonials?.getBoundingClientRect();
      const testimonialBottom = testimonialRect
        ? testimonialRect.bottom + scroll
        : Number.POSITIVE_INFINITY;
      // Keep the complete testimonial section visible until its bottom reaches
      // the viewport midpoint, then use that point for both directions.
      testimonialLandingScroll = Math.max(0, testimonialBottom - innerHeight * 0.5);
      downTriggerScroll = testimonialLandingScroll;
      footerLandingScroll = footer.getBoundingClientRect().top + scroll;
      // Start the reverse glide as soon as the visitor scrolls back above the footer.
      upTriggerScroll = footerLandingScroll - 36;
      if (!initialized) {
        atFooter = scroll >= (downTriggerScroll + footerLandingScroll) / 2;
        initialized = true;
      }
      previousScroll = scroll;
    };
    const frame = () => {
      raf = 0;
      if (!nearFooter && !reduced.matches) return;
      if (reduced.matches) {
        sx = sy = 1;
        light.style.transform = glow.style.transform = "none";
        content.style.filter = "none";
        content.style.opacity = "1";
        inner.style.opacity = "1";
        inner.style.transform = "none";
        return;
      }
      const VH = viewportHeight;
      const scroll = window.scrollY;
      const q = clamp((VH - (bandTop - scroll)) / (VH + bandHeight));
      const tx = 1 + 1.6 * ss(q),
        ty = 1 - 0.45 * ss(q);
      sx += (tx - sx) * SMOOTHING;
      sy += (ty - sy) * SMOOTHING;
      const transform = `scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      light.style.transform = glow.style.transform = transform;
      const fade = clamp(
        (window.scrollY - downTriggerScroll) /
          Math.max(1, footerLandingScroll - downTriggerScroll),
      );
      content.style.filter = !touch.matches && fade > 0.001 ? `blur(${(fade * 12).toFixed(2)}px)` : "none";
      content.style.opacity = !touch.matches && fade > 0.001 ? String(1 - fade * 0.85) : "1";
      content.style.willChange = !touch.matches && fade > 0.001 ? "filter, opacity" : "auto";
      const f = clamp((VH - (footerLandingScroll - scroll) - 0.1 * VH) / (0.5 * VH));
      inner.style.opacity = String(f);
      inner.style.transform = `translate3d(0,${(1 - f) * 6}vh,0)`;
      raf = requestAnimationFrame(frame);
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      frame();
    };
    const unsubscribe = subscribePageScroll((value) => {
      if (touch.matches || reduced.matches) { previousScroll = value; return; }
      const now = performance.now();
      const elapsed = now - previousScrollAt;
      if (elapsed > 0 && Math.abs(value - previousScroll) > 0.5) {
        scrollVelocity = (value - previousScroll) / elapsed * 1000;
      }
      const movingDown = value > previousScroll + 0.5;
      if (movingDown && !atFooter && value >= downTriggerScroll) {
        atFooter = true;
        programmaticScrollUntil = now + AUTO_SCROLL_DURATION * 1000 + 200;
        scrollToPosition(footerLandingScroll, AUTO_SCROLL_DURATION, Math.max(0, scrollVelocity));
      } else if (
        !movingDown &&
        atFooter &&
        performance.now() >= programmaticScrollUntil &&
        value <= upTriggerScroll
      ) {
        atFooter = false;
        programmaticScrollUntil = performance.now() + AUTO_SCROLL_DURATION * 1000 + 200;
        scrollToPosition(testimonialLandingScroll, AUTO_SCROLL_DURATION, Math.max(0, -scrollVelocity));
      }
      previousScroll = value;
      previousScrollAt = now;
    });
    const resize = () => {
      // Ignore height-only touch resizes caused by the browser chrome.
      if (touch.matches && Math.abs(innerWidth - viewportWidth) < 2) return;
      viewportWidth = innerWidth;
      viewportHeight = innerHeight;
      measure();
    };
    const layout = new ResizeObserver(measure);
    layout.observe(content);
    layout.observe(footer);
    const nearby = new Set<Element>();
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) nearby.add(entry.target);
        else nearby.delete(entry.target);
      }
      nearFooter = nearby.size > 0;
      cancelAnimationFrame(raf);
      if (nearFooter || reduced.matches) frame();
    }, { rootMargin: "240px" });
    measure();
    if (reduced.matches) frame();
    visibility.observe(band);
    visibility.observe(footer);
    window.addEventListener("resize", resize);
    reduced.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(raf);
      unsubscribe();
      window.removeEventListener("resize", resize);
      layout.disconnect();
      visibility.disconnect();
      reduced.removeEventListener("change", restart);
    };
  }, []);
  return (
    <div className="footer-transition-root">
      <PageBackground />
      <div ref={contentRef} className="footer-transition-content">{children}</div>
      <div id="transition-band" ref={bandRef} aria-hidden="true">
        <div className="tb-glow" />
        <div className="tb-light" />
      </div>
      <SiteFooter />
    </div>
  );
}
