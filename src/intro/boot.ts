/** Existing intro shell and dither scene; mascot orchestration adds no loader UI. */
import type { FaceController, RenderInput } from "../bot/face/controller";
import { INTRO_ENTRANCE_LEAD_MS, INTRO_WIPE_MS } from "./timing";
import { getIntroTransitionMask, getTransitionBandImages } from "../transitionGradient";

declare global {
  interface Window {
    __appReady?: boolean;
    __introActive?: boolean;
    __introStartedAt?: number;
    __introSceneReady?: boolean;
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
  let mascotFace: FaceController | null = null;
  let preparingFace: Promise<void> | null = null;
  const prepareFace = () => preparingFace ??= import("../bot/face/controller").then(({ FaceController }) => {
    if (ended || !mascotCanvas) return;
    mascotFace = new FaceController(mascotCanvas, performance.now());
    mascotFace.resize(74, window.devicePixelRatio || 1);
    if (mascotTrigger?.matches(":hover")) startMascotPeek();
  }).catch(() => {});
  let mascotFrame = 0,
    previousMascotFrame = 0;
  const transitionTimers: number[] = [];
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
  mascotTrigger?.addEventListener("pointerenter", () => { void prepareFace(); startMascotPeek(); });
  // Warm the optional peek on genuine input, rather than making its renderer
  // part of the loader's critical download/parse path.
  const warmFace = () => { void prepareFace(); };
  document.addEventListener("pointermove", warmFace, { once: true, passive: true });
  document.addEventListener("pointerdown", warmFace, { once: true, passive: true });
  document.addEventListener("keydown", warmFace, { once: true });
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
  const markSceneReady = () => {
    sceneReady = true;
    if (!window.__introSceneReady) {
      window.__introSceneReady = true;
      window.dispatchEvent(new Event("intro:scene-ready"));
    }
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
    document.removeEventListener("pointermove", warmFace);
    document.removeEventListener("pointerdown", warmFace);
    document.removeEventListener("keydown", warmFace);
    transitionTimers.forEach(window.clearTimeout);
  }, { once: true });
  if (!root) return;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      mediaReady = true;
      markSceneReady();
    }
  });
  if (!host) {
    markSceneReady();
    return;
  }
  import("./mountIntro")
    .then(({ mountIntro }) => {
      if (ended) return;
      unmount = mountIntro(host, {
        onProgress: () => {},
        onReady: () => {
          markSceneReady();
          greeting?.classList.add("is-visible");
        },
        onComplete: () => {
          markSceneReady();
        },
      });
    })
    .catch(() => {
      markSceneReady();
      greeting?.classList.add("is-visible");
    });
}
if (!isLab) boot();

export {};
