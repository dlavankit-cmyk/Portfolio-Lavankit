/** Existing intro shell and dither scene; mascot orchestration adds no loader UI. */
const BEAT_DROP_AT = 1.95;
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
    enterButton = root?.querySelector<HTMLButtonElement>("[data-intro-enter]");
  let sceneReady = !root,
    mediaReady = !window.__portfolioAssetsReady,
    unmount: (() => void) | undefined,
    ended = false,
    waitingForEnter = false;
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
      root.setAttribute("aria-hidden", "true");
      root.style.transition = "opacity 1500ms cubic-bezier(.4,0,.2,1), filter 1500ms cubic-bezier(.4,0,.2,1), transform 1500ms cubic-bezier(.4,0,.2,1)";
      root.style.opacity = "0";
      root.style.filter = "blur(10px)";
      root.style.transform = "translateY(-14px) scale(1.02)";
      root.style.pointerEvents = "none";
    }
    window.setTimeout(
      () => {
        unmount?.();
        root?.remove();
        window.__introActive = false;
        window.dispatchEvent(new Event("intro:done"));
      },
      root ? 1520 : 0,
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
      void entryAudio.play().then(() => {
        const syncRevealToBeat = () => {
          if (ended) return;
          if (entryAudio.currentTime >= BEAT_DROP_AT) {
            reveal();
            return;
          }
          requestAnimationFrame(syncRevealToBeat);
        };
        requestAnimationFrame(syncRevealToBeat);
      }).catch(() => window.setTimeout(reveal, BEAT_DROP_AT * 1000));
    } else {
      window.setTimeout(reveal, BEAT_DROP_AT * 1000);
    }
  });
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
