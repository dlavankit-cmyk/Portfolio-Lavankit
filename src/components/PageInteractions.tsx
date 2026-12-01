import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Tunable opening and scroll-interaction constants. */
export const FADE_START_LINE = 0.08; // 8% of viewport height
export const FADE_DISTANCE = 200; // px
export const LOAD_BLUR = 24; // px
export const LOAD_DURATION = 1.95; // seconds; let the homepage settle on the audio beat drop
export const STAGGER = 0.13; // seconds

const ENTRANCE_OFFSET = 10; // px, shared by hero and floating headers
const HEADER_DURATION = 1000; // ms
const LOAD_DELAY = 0; // Begin the first section on the loader's beat-drop reveal.

/**
 * Site-wide interaction wrapper. It manages every outermost `[data-fade]`
 * section below it with one requestAnimationFrame-driven scroll update.
 * `display: contents` ensures the wrapper cannot alter layout.
 */
export function PageInteractions({
  children,
  playOpening = true,
  blurOpening = true,
  scrollFade = true,
  openingDuration = LOAD_DURATION,
}: {
  children: ReactNode;
  playOpening?: boolean;
  blurOpening?: boolean;
  scrollFade?: boolean;
  openingDuration?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const all = Array.from(root.querySelectorAll<HTMLElement>("[data-fade]"));
    const sections = all.filter((node) => {
      const parent = node.parentElement?.closest("[data-fade]");
      return !parent || !root.contains(parent);
    });
    sections.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reduced = prefersReducedMotion || !blurOpening;
    const hero = root.querySelector<HTMLElement>("[data-hero-entrance]");
    const header = root.querySelector<HTMLElement>("[data-floating-header]");
    let startEntrance: (() => void) | undefined;
    let disposed = false;
    const animations: Animation[] = [];
    if (playOpening && !hero) {
      // Animating a 24px filter on every below-the-fold section creates many
      // large compositor layers. Only blocks visible during the opening need
      // the load reveal; lower blocks remain untouched until scrolled into view.
      const openingSections = sections
        .filter((section) => {
          const rect = section.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < window.innerHeight * 1.15;
        })
        // The first five blocks cover the full opening viewport. Capping here
        // avoids putting 24px GPU blur layers on live WebGL project canvases.
        .slice(0, 5);
      openingSections.forEach((section) => {
        section.style.willChange = "opacity, filter";
        const animation = section.animate(
            reduced
              ? [{ opacity: 0.08 }, { opacity: 1 }]
              : [
                  { opacity: 0.08, filter: `blur(${LOAD_BLUR}px)` },
                  { opacity: 1, filter: "blur(0px)" },
                ],
            {
              duration: reduced ? 220 : openingDuration * 1000,
              delay: LOAD_DELAY,
              easing: reduced ? "ease-out" : "cubic-bezier(.4, 0, .2, 1)",
              fill: "backwards",
            },
          );
        const clearLayerHint = () => {
          if (section.style.willChange === "opacity, filter") section.style.willChange = "";
        };
        animation.finished.then(clearLayerHint, clearLayerHint);
        animations.push(animation);
      });

      // Fixed case-study sidebar: opening reveal only, synchronized with block 1.
      const sidebar = root.querySelector<HTMLElement>('[data-entrance="last"]');
      if (sidebar) {
        animations.push(
          sidebar.animate(
            reduced
              ? [{ opacity: 0 }, { opacity: 1 }]
              : [
                  { opacity: 0.08, filter: `blur(${LOAD_BLUR}px)` },
                  { opacity: 1, filter: "blur(0px)" },
                ],
            {
              duration: reduced ? 220 : openingDuration * 1000,
              delay: LOAD_DELAY,
              easing: reduced ? "ease-out" : "cubic-bezier(.4, 0, .2, 1)",
              fill: "backwards",
            },
          ),
        );
      }
    }

    if (playOpening) {
      const contentDuration = hero
        ? (prefersReducedMotion ? 0 : openingDuration * 1000)
        : (reduced ? 220 : openingDuration * 1000);
      const sequence: Animation[] = [];
      if (hero) {
        const animation = hero.animate(
          prefersReducedMotion ? [{ opacity: 1 }, { opacity: 1 }] : [
            { opacity: 0, filter: `blur(${LOAD_BLUR}px)`, transform: `translate3d(0,${ENTRANCE_OFFSET}px,0)` },
            { opacity: 1, filter: "blur(0px)", transform: "translate3d(0,0,0)" },
          ],
          { duration: contentDuration, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" },
        );
        sequence.push(animation);
      }
      if (header) {
        header.inert = true;
        const animation = header.animate(
          prefersReducedMotion ? [{ opacity: 1 }, { opacity: 1 }] : [
            { opacity: 0, filter: `blur(${LOAD_BLUR}px)`, transform: `translate3d(0,-${ENTRANCE_OFFSET}px,0)` },
            { opacity: 1, filter: "blur(0px)", transform: "translate3d(0,0,0)" },
          ],
          { duration: prefersReducedMotion ? 0 : HEADER_DURATION, delay: contentDuration,
            easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" },
        );
        animation.finished.then(() => { header.inert = false; }, () => {});
        sequence.push(animation);
      }
      animations.push(...sequence);
      if (hero) {
        const lastAnimation = sequence[sequence.length - 1];
        lastAnimation?.finished.then(() => {
          if (disposed) return;
          hero.dataset.entranceComplete = "true";
          window.dispatchEvent(new Event("home:entrance-complete"));
        }, () => {});
        if (window.__introActive && document.getElementById("intro")?.dataset.entranceStarted !== "true") {
          sequence.forEach(animation => animation.pause());
          let started = false;
          startEntrance = () => {
            if (started) return;
            started = true;
            sequence.forEach(animation => animation.play());
          };
          window.addEventListener("intro:entrance", startEntrance, { once: true });
          window.addEventListener("intro:done", startEntrance, { once: true });
        }
      }
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      if (!scrollFade) return;
      const start = window.innerHeight * FADE_START_LINE;
      for (const section of sections) {
        const top = section.getBoundingClientRect().top;
        const raw = Math.max(0, Math.min(1, (start - top) / FADE_DISTANCE));
        // Predominantly linear with a very slight ease-out bias.
        const progress = raw + 0.08 * raw * (1 - raw);
        const opacity = raw >= 0.97 ? 0 : 1 - progress;
        section.style.opacity = opacity.toFixed(3);
        section.style.filter = "";
        section.style.pointerEvents = opacity < 0.03 ? "none" : "";
        section.style.willChange = raw > 0 && raw < 1 ? "opacity" : "";
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    if (scrollFade) {
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
    }
    // Natural-size media can change the page height when metadata/images arrive.
    const resizeObserver = new ResizeObserver(schedule);
    if (scrollFade) root.querySelectorAll("main").forEach((main) => resizeObserver.observe(main));
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
      if (startEntrance) {
        window.removeEventListener("intro:entrance", startEntrance);
        window.removeEventListener("intro:done", startEntrance);
      }
      if (hero) delete hero.dataset.entranceComplete;
      if (header) header.inert = false;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver.disconnect();
      sections.forEach((section) => {
        section.style.opacity = "";
        section.style.filter = "";
        section.style.pointerEvents = "";
        section.style.willChange = "";
      });
    };
  }, [playOpening, blurOpening, scrollFade, openingDuration]);

  return (
    <div ref={rootRef} className="contents">
      {children}
    </div>
  );
}
