import { useEffect, useRef, useState } from "react";
import { SafeBotAvatar as BotAvatar } from "./SafeBotAvatar";
import { botConfig } from "./config";
import { accessoryIds } from "./accessories";
import { GhostRuntime, type View } from "./personality/runtime";
import { ghostConfig as C } from "./personality/ghostConfig";
import { eventNames, resetStorage, storageRead } from "./personality/core";
import "./bot.css";
import "./personality/personality.css";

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

export default function PortfolioBot() {
  const [ready, setReady] = useState(() => !window.__introActive);
  const [view, setView] = useState(initial);
  const [debugTick, setDebugTick] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<GhostRuntime | null>(null);
  const grab = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const reveal = () => setReady(true);
    window.addEventListener("intro:done", reveal);
    if (!window.__introActive) reveal();
    return () => window.removeEventListener("intro:done", reveal);
  }, []);
  useEffect(() => {
    if (!ready || !root.current || !body.current || !bubble.current || !canvas.current) return;
    const r = new GhostRuntime(root.current, body.current, bubble.current, canvas.current, setView);
    runtime.current = r;
    return () => {
      runtime.current = null;
      r.destroy();
    };
  }, [ready]);
  useEffect(() => {
    if (!view.debug) return;
    const timer = setInterval(() => setDebugTick((t) => t + 1), C.idle.activityCheck);
    return () => clearInterval(timer);
  }, [view.debug]);
  const r = runtime.current;
  const caseStudy = location.hash.startsWith("#/work/");
  const pose =
    view.effect === "sulk"
      ? { yaw: -C.visuals.sulkYaw, pitch: 0, roll: 0 }
      : caseStudy
        ? { yaw: C.visuals.caseYaw, pitch: C.visuals.casePitch, roll: 0 }
        : view.hover
          ? {
              yaw: view.picker ? view.pose?.yaw || 0 : 0,
              pitch: view.picker ? C.visuals.pickerPitch : 0,
              roll: 0,
            }
          : view.pose;
  return ready ? (
    <>
      <div
        ref={root}
        className={
          "portfolio-bot ghost-bot" +
          (view.dragging ? " is-shivering" : "") +
          (view.picker ? " picker-open" : "")
        }
        data-sleeping={view.sleeping}
        onPointerEnter={() => runtime.current?.hover(true)}
        onPointerLeave={() => {
          if (!runtime.current?.view.dragging) runtime.current?.hover(false);
        }}
      >
        <div
          ref={body}
          className="ghost-body"
          data-effect={view.effect}
          onPointerDown={(e) => {
            if (e.button !== 0 || !runtime.current) return;
            grab.current = runtime.current.pointerDown(e.clientX, e.clientY);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              runtime.current?.pointerMove(e.clientX, e.clientY, grab.current);
          }}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            runtime.current?.pointerUp(e.clientX, e.clientY);
            e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={(e) => runtime.current?.pointerUp(e.clientX, e.clientY, true)}
          onLostPointerCapture={(e) => runtime.current?.pointerUp(e.clientX, e.clientY, true)}
        >
          <BotAvatar
            {...botConfig}
            type="ghost"
            size="clamp(50px,5.5vw,70px)"
            color={view.dark ? "#ffffff" : "#000000"}
            ink={view.dark ? "#111111" : "#ffffff"}
            shading="smooth"
            hat={view.hat}
            accessoryColor="#9099b5"
            state={view.sleeping ? "sleeping" : view.happy ? "working" : "default"}
            face="eyes"
            headphones={view.headphones}
            turn={view.hover ? 0 : 1}
            jumpEvery={0}
            jumpStretch={1.8}
            jumpSquash={2}
            jumpSquashEase="bouncy"
            jumpRiseEase="bouncy"
            jumpSpin={0}
            speed={0.85}
            paused={document.hidden}
            interactive={!caseStudy && !view.dragging && !view.sleeping && !view.hover}
            pose={view.sleeping ? undefined : pose}
            aria-hidden="true"
          />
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
