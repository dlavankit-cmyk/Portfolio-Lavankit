import { useEffect, useRef, useState } from "react";
import { stopScrollMomentum } from "../smoothScroll";
import { SafeBotAvatar as BotAvatar, preloadBotAvatars } from "./SafeBotAvatar";
import { botConfig } from "./config";
import { accessoryIds } from "./accessories";
import { GhostRuntime, type View } from "./personality/runtime";
import { ghostConfig as C } from "./personality/ghostConfig";
import { eventNames, resetStorage, storageRead } from "./personality/core";
import "./bot.css";
import "./personality/personality.css";
import "./face/face.css";

const initial: View = {
  dark: false,
  picker: false,
  hover: false,
  dragging: false,
  sleeping: false,
  happy: false,
  hat: "none",
  headphones: false,
  pose: undefined,
  effect: "",
  game: null,
  bubble: null,
  debug: false,
  force: false,
};

export default function PortfolioBot({
  firstScrollGate = false,
  firstScrollTriggered = false,
  isHome = false,
}: {
  firstScrollGate?: boolean;
  firstScrollTriggered?: boolean;
  isHome?: boolean;
}) {
  const [ready, setReady] = useState(() => !window.__introActive);
  useEffect(() => {
    // Accessory previews are hidden during the loader. Warm them at the start
    // of the existing wipe, well before the mascot can be opened.
    if (!window.__introActive) {
      const timer = window.setTimeout(preloadBotAvatars, 0);
      return () => clearTimeout(timer);
    }
    window.addEventListener("intro:reveal", preloadBotAvatars, { once: true });
    return () => window.removeEventListener("intro:reveal", preloadBotAvatars);
  }, []);
  const [view, setView] = useState(initial);
  const [debugTick, setDebugTick] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<GhostRuntime | null>(null);
  const liveCanvas = useRef<HTMLCanvasElement>(null);
  const grab = useRef({ x: 0, y: 0 });
  const firstTeleportPending = useRef(firstScrollGate);
  const teleportTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [teleport, setTeleport] = useState<"collapse" | "vanish" | "reappear" | "expand" | null>(null);
  useEffect(() => {
    const reveal = () => setReady(true);
    window.addEventListener("intro:done", reveal);
    if (!window.__introActive) reveal();
    return () => window.removeEventListener("intro:done", reveal);
  }, []);
  useEffect(() => {
    if (!ready || !root.current || !body.current || !bubble.current || !canvas.current) return;
    const r = new GhostRuntime(
      root.current,
      body.current,
      bubble.current,
      canvas.current,
      setView,
      liveCanvas.current || undefined,
    );
    if (firstScrollGate) r.setLandingWait(true);
    runtime.current = r;
    return () => {
      runtime.current = null;
      r.destroy();
    };
  // Keep the runtime alive as the first-scroll gate opens. Recreating it here
  // cancels the center-to-side teleport before its animation can run.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    if (!ready || !isHome || !runtime.current) return;
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    const ghost = runtime.current;
    let footerActive = false;
    const applyContrast = () => {
      const pageDark = document.documentElement.classList.contains("dark");
      ghost.setContrastTheme(footerActive ? !pageDark : pageDark);
    };
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        footerActive = !!entry?.isIntersecting;
        applyContrast();
      },
      { rootMargin: "-30% 0px -30% 0px", threshold: 0 },
    );
    const themeObserver = new MutationObserver(applyContrast);
    footerObserver.observe(footer);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    applyContrast();
    return () => {
      footerObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [isHome, ready]);
  useEffect(() => {
    if (firstScrollGate) firstTeleportPending.current = true;
    if (!ready || !isHome || !runtime.current || !firstTeleportPending.current) return;
    const positionForLanding = () => {
      const ghost = runtime.current;
      if (!ghost) return;
      const intro = document.getElementById("about");
      const size = ghost.size;
      const target = {
        left: (innerWidth - size) / 2,
        top: ghost.floor - 24,
        right: (innerWidth + size) / 2,
        bottom: ghost.floor - 24 + size,
      };
      const text = intro?.getBoundingClientRect();
      const overlapsText = !!text && target.right > text.left && target.left < text.right && target.bottom > text.top - 12 && target.top < text.bottom + 12;
      const center = innerWidth >= 768 && innerHeight >= 840 && !overlapsText;
      ghost.setLandingCenter(center);
    };
    positionForLanding();
    window.addEventListener("resize", positionForLanding);
    const intro = document.getElementById("about");
    const observer = intro ? new ResizeObserver(positionForLanding) : undefined;
    if (intro) observer?.observe(intro);
    return () => {
      window.removeEventListener("resize", positionForLanding);
      observer?.disconnect();
    };
  }, [firstScrollGate, isHome, ready]);
  useEffect(() => {
    if (!ready || !runtime.current) return;
    const ghost = runtime.current;
    teleportTimers.current.forEach(clearTimeout);
    teleportTimers.current = [];
    if (firstScrollGate) {
      ghost.setLandingWait(true);
      firstTeleportPending.current = true;
      return;
    }
    if (!isHome) {
      ghost.setLandingWait(false);
      setTeleport(null);
      if (firstScrollTriggered) firstTeleportPending.current = false;
      return;
    }
    if (firstTeleportPending.current && firstScrollTriggered && ghost.landingCenter) {
      firstTeleportPending.current = false;
      setTeleport("collapse");
      teleportTimers.current = [
        setTimeout(() => {
          ghost.moveLandingToSide(250);
          setTeleport("reappear");
        }, 370),
        setTimeout(() => setTeleport("expand"), 620),
        setTimeout(() => setTeleport(null), 1050),
        setTimeout(() => {
          ghost.setLandingWait(false);
          ghost.sayFirstProject();
        }, 1300),
      ];
    } else if (firstTeleportPending.current && firstScrollTriggered) {
      firstTeleportPending.current = false;
      ghost.setLandingWait(false);
      ghost.sayFirstProject();
    } else {
      ghost.setLandingWait(false);
    }
  }, [ready, firstScrollGate, firstScrollTriggered, isHome]);
  useEffect(() => () => teleportTimers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!view.debug) return;
    const timer = setInterval(() => setDebugTick((t) => t + 1), C.idle.activityCheck);
    return () => clearInterval(timer);
  }, [view.debug]);
  const r = runtime.current;
  return ready ? (
    <>
      <div
        ref={root}
        data-lenis-prevent-touch
        className={
          "portfolio-bot ghost-bot" +
          (view.dragging ? " is-shivering" : "") +
          (view.picker ? " picker-open" : "")
        }
        data-sleeping={view.sleeping}
        data-teleport={teleport || undefined}
        onPointerEnter={() => runtime.current?.hover(true)}
        onPointerLeave={() => {
          if (!runtime.current?.view.dragging) runtime.current?.hover(false);
        }}
      >
        <div
          ref={body}
          className="ghost-body ghost-body--live"
          data-effect={view.effect}
          onPointerDown={(e) => {
            if (e.button !== 0 || !runtime.current) return;
            e.preventDefault();
            e.stopPropagation();
            stopScrollMomentum();
            grab.current = runtime.current.pointerDown(e.clientX, e.clientY);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.preventDefault();
              e.stopPropagation();
              runtime.current?.pointerMove(e.clientX, e.clientY, grab.current);
            }
          }}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            e.preventDefault();
            e.stopPropagation();
            runtime.current?.pointerUp(e.clientX, e.clientY);
            e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={(e) => runtime.current?.pointerUp(e.clientX, e.clientY, true)}
          onLostPointerCapture={(e) => runtime.current?.pointerUp(e.clientX, e.clientY, true)}
        >
          <canvas ref={liveCanvas} className="ghost-live-canvas" aria-hidden="true" />
        </div>
        <button
          className="ghost-accessory-target"
          aria-label="Change ghost accessory"
          onPointerEnter={() => runtime.current?.picker(true)}
          onFocus={() => {
            runtime.current?.hover(true);
            runtime.current?.picker(true);
          }}
          onClick={() => runtime.current?.picker(!view.picker)}
        />
        {view.picker && !view.dragging && !view.sleeping && (
          <div
            className="ghost-accessories"
            style={{
              left: Math.max(120, Math.min(innerWidth - 120, (r?.x || 0) + 30)) - (r?.x || 0),
            }}
            onPointerMove={(e) => runtime.current?.pickerGaze(e.clientX)}
            role="group"
            aria-label="Ghost hats"
          >
            {accessoryIds.map((item) => (
              <button
                key={item}
                aria-label={item === "none" ? "Remove accessories" : item}
                aria-pressed={item === "headphones" ? view.headphones : view.hat === item}
                onClick={() => runtime.current?.accessory(item)}
              >
                {item === "none" ? (
                  <span aria-hidden="true" className="ghost-remove-accessory">
                    ×
                  </span>
                ) : (
                  <span
                    className={
                      "ghost-accessory-crop" +
                      (item === "headphones" ? " ghost-headphones-crop" : "")
                    }
                    aria-hidden="true"
                  >
                    <BotAvatar
                      type="ghost"
                      size={54}
                      color={view.dark ? "#ffffff" : "#000000"}
                      ink={view.dark ? "#111111" : "#ffffff"}
                      shading="smooth"
                      hat={item === "headphones" ? "none" : item}
                      headphones={item === "headphones"}
                      accessoryColor="#9099b5"
                      paused
                      interactive={false}
                      pose={{ yaw: 0, pitch: 0, roll: 0 }}
                    />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <canvas ref={canvas} className="ghost-effects" aria-hidden="true" />
      <div
        ref={bubble}
        hidden={!view.bubble}
        className={"ghost-personality-bubble" + (view.bubble?.offer ? " ghost-game-offer" : "")}
        data-teleport={teleport ? "true" : undefined}
        aria-hidden={view.bubble?.offer ? undefined : true}
      >
        <div className="ghost-bubble-content" key={view.bubble?.start}>
          {view.bubble?.tip && <span aria-hidden="true">💡 </span>}
          {view.bubble?.text}
          {view.bubble?.offer && (
            <div className="ghost-game-chips">
              <button
                disabled={matchMedia("(prefers-reduced-motion: reduce)").matches}
                onClick={() => r?.startGame("catch")}
              >
                Catch me
              </button>
              <button onClick={() => r?.startGame("hide")}>Hide &amp; seek</button>
              <button
                disabled={matchMedia("(prefers-reduced-motion: reduce)").matches}
                onClick={() => r?.startGame("party")}
              >
                Party
              </button>
              <button onClick={() => r?.dismissOffer()}>Nah</button>
            </div>
          )}
        </div>
      </div>
      {view.debug && (
        <aside className="ghost-debug" aria-label="Ghost debug tools" data-tick={debugTick}>
          <details open>
            <summary>Ghost debug</summary>
            <label>
              <input
                type="checkbox"
                checked={view.force}
                onChange={(e) => {
                  if (r) {
                    r.speech.force = e.target.checked;
                    r.emit("rest");
                  }
                }}
              />
              Force speech
            </label>
            <pre>
              {JSON.stringify(
                {
                  game: r?.games.active,
                  throws: r?.throws,
                  sleeping: view.sleeping,
                  picker: view.picker,
                  speechGap: Math.max(
                    0,
                    C.speech.gap - (performance.now() - (r?.speech.last || 0)),
                  ),
                  ambientIn: Math.max(0, (r?.speech.nextAmbient || 0) - performance.now()),
                  offerSuppressed: Math.max(0, (r?.games.suppressedUntil || 0) - performance.now()),
                  bestCatch: storageRead("best:catch"),
                  bestHide: storageRead("best:hide"),
                  bestBounces: storageRead("best:bounces"),
                },
                null,
                2,
              )}
            </pre>
            {eventNames.map((event) => (
              <button key={event} onClick={() => r?.debugFire(event)}>
                {event}
              </button>
            ))}
            {(["catch", "hide", "party"] as const).map((game) => (
              <button key={game} onClick={() => r?.startGame(game)}>
                Start {game}
              </button>
            ))}
            <button onClick={() => r?.finishGame(true)}>Win game</button>
            <button onClick={() => r?.finishGame(false)}>End game</button>
            <button
              onClick={() => {
                r?.resetGames();
                resetStorage();
                setDebugTick((t) => t + 1);
              }}
            >
              Reset games and storage
            </button>
            <pre>
              {r?.log
                .map((e) => Math.round(e.at) + " " + e.type + (e.id ? " " + e.id : ""))
                .join("\n")}
            </pre>
          </details>
        </aside>
      )}
    </>
  ) : null;
}
