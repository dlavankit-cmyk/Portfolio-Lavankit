/** Existing intro shell and dither scene; mascot orchestration adds no loader UI. */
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
    greeting = root?.querySelector<HTMLElement>("[data-intro-greeting]");
  let sceneReady = !root,
    mediaReady = !window.__portfolioAssetsReady,
    unmount: (() => void) | undefined,
    ended = false;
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
    setProgress(1);
    window.dispatchEvent(new Event("intro:reveal"));
    if (root) {
      root.style.transition = "opacity 200ms ease-out";
      root.style.opacity = "0";
      root.style.pointerEvents = "none";
    }
    window.setTimeout(
      () => {
        unmount?.();
        root?.remove();
        window.__introActive = false;
        window.dispatchEvent(new Event("intro:done"));
      },
      root ? 200 : 0,
    );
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
    if (complete && performance.now() - introStartedAt >= minimumVisibleMs) {
      window.dispatchEvent(new Event("loader:loadComplete"));
      reveal();
    } else frame = requestAnimationFrame(poll);
  };
  frame = requestAnimationFrame(poll);
  window.addEventListener("pagehide", () => cancelAnimationFrame(frame), { once: true });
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
