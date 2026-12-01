import { useEffect, useRef, type ReactNode } from "react";
import { PageBackground } from "./PageBackground";
import { SiteFooter } from "./SiteFooter";
import { scrollToPosition, subscribePageScroll } from "../smoothScroll";
import "./footer-transition.css";

const IW = 512,
  IH = 512,
  T0 = 0.2,
  FN = 0.5,
  DN = 0.2;
const BAND_HEIGHT = 0.9,
  SMOOTHING = 0.06;
const AUTO_SCROLL_DURATION = 1.8;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (value: number) => {
  const u = clamp(value);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
function buildImage(alphaOfU: (u: number) => number, rgb: number[]) {
  const canvas = document.createElement("canvas");
  canvas.width = IW;
  canvas.height = IH;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(IW, IH);
  for (let y = 0; y < IH; y++) {
    const t = y / (IH - 1);
    for (let x = 0; x < IW; x++) {
      const xn = (2 * x) / (IW - 1) - 1;
      const edge = T0 - DN * xn * xn;
      const u = (t - edge) / FN,
        offset = (y * IW + x) * 4;
      image.data[offset] = rgb[0];
      image.data[offset + 1] = rgb[1];
      image.data[offset + 2] = rgb[2];
      image.data[offset + 3] = Math.round(255 * clamp(alphaOfU(u)));
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}
let bandImages: { light: string; glow: string } | undefined;
function getBandImages() {
  return (bandImages ??= {
    light: buildImage(ss, [0, 0, 0]),
    glow: buildImage((u) => 0.62 * Math.pow(Math.sin(Math.PI * clamp(u)), 1.2), [52, 80, 43]),
  });
}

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
    const images = getBandImages();
    light.style.webkitMaskImage = light.style.maskImage = `url(${images.light})`;
    glow.style.backgroundImage = `url(${images.glow})`;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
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
      initialized = false;
    const measure = () => {
      const scroll = window.scrollY;
      band.style.height = Math.round(innerHeight * BAND_HEIGHT) + "px";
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
      if (reduced.matches) {
        sx = sy = 1;
        light.style.transform = glow.style.transform = "none";
        content.style.filter = "none";
        content.style.opacity = "1";
        inner.style.opacity = "1";
        inner.style.transform = "none";
        return;
      }
      const VH = innerHeight,
        rect = band.getBoundingClientRect();
      const q = clamp((VH - rect.top) / (VH + rect.height));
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
      content.style.filter = fade > 0.001 ? `blur(${(fade * 12).toFixed(2)}px)` : "none";
      content.style.opacity = fade > 0.001 ? String(1 - fade * 0.85) : "1";
      content.style.willChange = fade > 0.001 ? "filter, opacity" : "auto";
      const f = clamp((VH - footer.getBoundingClientRect().top - 0.1 * VH) / (0.5 * VH));
      inner.style.opacity = String(f);
      inner.style.transform = `translate3d(0,${(1 - f) * 6}vh,0)`;
      raf = requestAnimationFrame(frame);
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      frame();
    };
    const unsubscribe = subscribePageScroll((value) => {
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
    measure();
    frame();
    window.addEventListener("resize", measure);
    reduced.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(raf);
      unsubscribe();
      window.removeEventListener("resize", measure);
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
