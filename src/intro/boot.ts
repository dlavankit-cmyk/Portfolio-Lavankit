/** Existing intro shell and dither scene; mascot orchestration adds no loader UI. */
import { FaceController, type RenderInput } from "../bot/face/controller";
import { INTRO_ENTRANCE_LEAD_MS, INTRO_WIPE_MS } from "./timing";
import { getIntroTransitionMask, getTransitionBandImages } from "../transitionGradient";

declare global {
  interface Window {
    __appReady?: boolean;
    __introActive?: boolean;
    __introStartedAt?: number;
    __portfolioAssetsReady?: Promise<unknown>;
    __portfolioLoadProgress?: number;
  }
}
const isLab =
  location.pathname.replace(/\/$/, "") === "/ghost-lab" ||
  location.pathname.replace(/\/$/, "") === "/mascot-lab" ||
  location.hash === "#/mascot-lab" ||
  location.pathname.replace(/\/$/, "") === "/bot-lab";
function boot() {
  const root = document.getElementById("intro"),
    host = root?.querySelector<HTMLElement>("[data-intro-stage]"),
    bar = root?.querySelector<HTMLElement>("[data-intro-bar]"),
    greeting = root?.querySelector<HTMLElement>("[data-intro-greeting]"),
    enterButton = root?.querySelector<HTMLButtonElement>("[data-intro-enter]"),
    mascotTrigger = root?.querySelector<HTMLElement>("[data-intro-cta]"),
    mascotCanvas = root?.querySelector<HTMLCanvasElement>("[data-intro-mascot]"),
    introWipe = root && document.getElementById("intro-wipe");
  if (introWipe) {
    const glow = introWipe.querySelector<HTMLElement>(".tb-glow");
    const images = getTransitionBandImages();
    root?.style.setProperty("--intro-mask", "url(" + getIntroTransitionMask() + ")");
    if (glow) glow.style.backgroundImage = "url(" + images.glow + ")";
  }
  let sceneReady = !root,
    mediaReady = !window.__portfolioAssetsReady,
    unmount: (() => void) | undefined,
    ended = false,
    waitingForEnter = false;
  const mascotFace = mascotCanvas ? new FaceController(mascotCanvas, performance.now()) : null;
  let mascotFrame = 0,
    previousMascotFrame = 0;
  const transitionTimers: number[] = [];
  mascotFace?.resize(74, window.devicePixelRatio || 1);
  const stopMascotPeek = () => {
    if (mascotFrame) cancelAnimationFrame(mascotFrame);
    mascotFrame = 0;
  };
  const drawMascotPeek = (now: number) => {
    mascotFrame = 0;
    if (ended || !mascotTrigger?.matches(":hover")) return;
    const dt = Math.min(0.05, Math.max(0, (now - previousMascotFrame) / 1000));
    previousMascotFrame = now;
    const face: RenderInput = {
      dark: !document.documentElement.classList.contains("dark"),
      hat: "none",
      headphones: false,
      asleep: false,
      dragged: false,
      picker: false,
      hover: true,
      caseStudy: false,
      pose: undefined,
      x: 0,
      y: 0,
      gazeX: Math.sin(now * 0.0012) * 0.7,
      gazeY: Math.sin(now * 0.0018 + 1) * 0.24,
      bubble: null,
    };
    mascotFace?.draw(now, dt, face);
    mascotFrame = requestAnimationFrame(drawMascotPeek);
  };
  const startMascotPeek = () => {
    if (!mascotFace || mascotFrame || root?.dataset.ready !== "true") return;
    previousMascotFrame = performance.now();
    mascotFrame = requestAnimationFrame(drawMascotPeek);
  };
  mascotTrigger?.addEventListener("pointerenter", startMascotPeek);
  mascotTrigger?.addEventListener("pointerleave", stopMascotPeek);
  const minimumVisibleMs = root ? 5000 : 0;
  const introStartedAt = window.__introStartedAt ?? performance.now();
  window.__portfolioAssetsReady?.then(() => {
    mediaReady = true;
  });
  const setProgress = (p: number) => {
    if (bar) bar.style.transform = `scaleX(${p})`;
    window.dispatchEvent(new CustomEvent("loader:progress", { detail: { progress: p } }));
  };
  const reveal = () => {
    if (ended) return;
    ended = true;
    stopMascotPeek();
    mascotFace?.destroy();
    setProgress(1);
    if (!root) {
      window.dispatchEvent(new Event("intro:reveal"));
      window.__introActive = false;
      window.dispatchEvent(new Event("intro:done"));
      return;
    }
    root.setAttribute("aria-hidden", "true");
    root.dataset.transitioning = "true";
    root.style.pointerEvents = "none";
    introWipe?.classList.add("is-active");
    // Start Home now, behind the still-visible loader. Its entrance has time
    // to settle before the rising feather uncovers the hero.
    window.dispatchEvent(new Event("intro:reveal"));

    // Only remove the intro after the entire feather has passed the top.
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 220 : INTRO_WIPE_MS;
    transitionTimers.push(window.setTimeout(() => {
      root.dataset.entranceStarted = "true";
      window.dispatchEvent(new Event("intro:entrance"));
    }, Math.max(0, duration - INTRO_ENTRANCE_LEAD_MS)));
    transitionTimers.push(window.setTimeout(() => {
      unmount?.();
      root.remove();
      introWipe?.remove();
      window.__introActive = false;
      window.dispatchEvent(new Event("intro:done"));
    }, duration));
  };
  let frame = 0;
  const poll = () => {
    const complete = !!window.__appReady && sceneReady && mediaReady;
    setProgress(
      complete
        ? 1
        : Math.min(
            0.99,
            (window.__portfolioLoadProgress ?? (mediaReady ? 1 : 0)) * 0.8 +
              (window.__appReady ? 0.15 : 0) +
              (sceneReady ? 0.05 : 0),
          ),
    );
    if (complete && performance.now() - introStartedAt >= minimumVisibleMs && !waitingForEnter) {
      window.dispatchEvent(new Event("loader:loadComplete"));
      if (root) {
        waitingForEnter = true;
        root.dataset.ready = "true";
        root.setAttribute("aria-hidden", "false");
        enterButton?.focus({ preventScroll: true });
      } else reveal();
    } else frame = requestAnimationFrame(poll);
  };
  frame = requestAnimationFrame(poll);
  enterButton?.addEventListener("click", () => {
    if (!waitingForEnter) return;
    enterButton.disabled = true;
    // Keep the player outside the fading loader node so playback survives its removal.
    const entryAudio = document.querySelector<HTMLAudioElement>("[data-intro-audio]");
    if (entryAudio) {
      entryAudio.currentTime = 0;
      void entryAudio.play().catch(() => {});
    }
    // Keep the scene alive while the gradient uncovers Home from bottom to top.
    reveal();
  });
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(frame);
    stopMascotPeek();
    transitionTimers.forEach(window.clearTimeout);
  }, { once: true });
  if (!root) return;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      mediaReady = true;
      sceneReady = true;
    }
  });
  if (!host) {
    sceneReady = true;
    return;
  }
  import("./mountIntro")
    .then(({ mountIntro }) => {
      if (ended) return;
      unmount = mountIntro(host, {
        onProgress: () => {},
        onReady: () => {
          sceneReady = true;
          greeting?.classList.add("is-visible");
        },
        onComplete: () => {
          sceneReady = true;
        },
      });
    })
    .catch(() => {
      sceneReady = true;
      greeting?.classList.add("is-visible");
    });
}
if (!isLab) boot();

export {};
