import Lenis from "lenis";

export const SCROLL_LERP = 0.07;
export const SCROLL_WHEEL_MULTIPLIER = 0.8;

let lenis: Lenis | null = null;
const scrollSubscribers = new Set<(scroll: number) => void>();
/** Reports both Lenis and native scroll updates, including scrollbar dragging. */
export function subscribePageScroll(callback: (scroll: number) => void) {
  let last = window.scrollY;
  const emit = (scroll: number) => {
    if (Math.abs(scroll - last) < 0.5) return;
    last = scroll;
    callback(scroll);
  };
  scrollSubscribers.add(emit);
  const native = () => {
    emit(window.scrollY);
  };
  window.addEventListener("scroll", native, { passive: true });
  return () => {
    scrollSubscribers.delete(emit);
    window.removeEventListener("scroll", native);
  };
}

/**
 * Softer, slightly slower wheel scrolling for every page. Skipped when the
 * visitor prefers reduced motion, so native scrolling is used instead.
 */
export function initSmoothScroll() {
  if (lenis) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const touch = window.matchMedia("(max-width: 767px), (pointer: coarse)");
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    lenis?.destroy();
    lenis = null;
  };
  const sync = () => {
    stop();
    if (reduced.matches) return;
    lenis = new Lenis({
      lerp: SCROLL_LERP,
      wheelMultiplier: SCROLL_WHEEL_MULTIPLIER,
      smoothWheel: true,
      syncTouch: touch.matches,
      syncTouchLerp: SCROLL_LERP,
      touchInertiaExponent: 1.7,
    });
    lenis.on("scroll", ({ scroll }: Lenis) => scrollSubscribers.forEach(callback => callback(scroll)));
    const tick = (time: number) => {
      lenis?.raf(time);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  sync();
  reduced.addEventListener("change", sync);
  touch.addEventListener("change", sync);
  return () => {
    stop();
    reduced.removeEventListener("change", sync);
    touch.removeEventListener("change", sync);
  };
}

/** Scrolls to an element by id, honouring its CSS `scroll-margin-top`. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = -(parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.4 });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Smoothly moves to an absolute document position, using the shared Lenis instance. */
export function scrollToPosition(top: number, duration = 0.9, initialVelocity = 0) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const position = Math.max(0, Math.min(top, document.documentElement.scrollHeight - window.innerHeight));
  const distance = Math.abs(position - window.scrollY);
  const tangent = distance > 0 ? Math.min(3, Math.max(0, Math.abs(initialVelocity) * duration / distance)) : 0;
  if (lenis) {
    lenis.scrollTo(position, reduced
      ? { immediate: true, force: true }
      : {
          duration,
          lock: true,
          easing: (progress) => {
            // Start with the incoming wheel/trackpad velocity, then ease smoothly
            // to a stop at the destination instead of pausing before the glide.
            return tangent * progress + (3 - 2 * tangent) * progress ** 2 + (tangent - 2) * progress ** 3;
          },
        });
  } else {
    window.scrollTo({ top: position, behavior: reduced ? "instant" : "smooth" });
  }
}

export function jumpToTop() {
  jumpToPosition(0);
}

/** Cancel page momentum when a separate drag gesture starts. */
export function stopScrollMomentum() {
  lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
}

/** Freezes the current scroll position immediately (used by project focus mode). */
export function lockSmoothScroll() {
  if (!lenis) return;
  // Cancel any remaining interpolation/momentum at the current rendered position.
  lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  lenis.stop();
}

/** Resumes wheel/touch scrolling after project focus mode closes. */
export function unlockSmoothScroll() {
  lenis?.start();
}

/** Refresh page bounds before restoring a newly mounted route's position. */
export function jumpToPosition(top: number) {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { immediate: true, force: true });
  } else {
    window.scrollTo({ top, behavior: "instant" });
  }
}
