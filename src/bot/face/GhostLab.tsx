import { labClock } from "./labClock";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { accessoryIds } from "../accessories";
import { GhostPainter, basePose, type Outfit } from "./renderer";
import { FaceModel, mapEvent } from "./model";
import {
  expressionNames,
  expressions,
  eyeShapes,
  mouthShapes,
  type Expression,
  type ExpressionPose,
  type Eye,
  type Mouth,
} from "./expressions";
import { eventNames, releaseVelocity, SpeechEngine, type GhostEvent, type Sample } from "../personality/core";
import { ghostConfig } from "../personality/ghostConfig";
import { ghostLines } from "../personality/ghostLines";
import "./lab.css";
type Controls = {
  name: Expression;
  intensity: number;
  scale: number;
  outfit: Outfit;
  slow: boolean;
  freeze: boolean;
  gaze: boolean;
  motion: number;
  speed: number;
  reactionHold: number;
  blinkRate: number;
  speechChance: number;
  forceSpeech: boolean;
  talk: string;
  talkId: number;
  custom: ExpressionPose | null;
};
function Preview({
  controls,
  dark,
  staticName,
  activeEvent,
}: {
  controls: Controls;
  dark: boolean;
  staticName?: Expression;
  activeEvent?: GhostEvent | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(controls);
  current.current = controls;
  const model = useRef(new FaceModel());
  const timeRef = useRef(0);
  const talkRef = useRef({ id: -1, start: 0 });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const size = 80 * controls.scale,
      dpr = Math.min(devicePixelRatio || 1, 2);
    el.width = Math.round(size * 1.5 * dpr);
    el.height = Math.round(size * 1.5 * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const painter = new GhostPainter(ctx),
      pointer = { x: 0, y: 0 };
    let last = 0,
      time = 0,
      ended = false,
      eventApplied = false;
    const paint = (now: number) => {
      if (ended || document.hidden) return;
      const c = current.current,
        dt = staticName
          ? 0
          : Math.min(0.05, (now - (last || now)) / 1000) * (c.slow ? 0.25 : c.speed);
      last = now;
      time += dt * 1000;
      timeRef.current = time;
      if (talkRef.current.id !== c.talkId) talkRef.current = { id: c.talkId, start: time };
      if (activeEvent && !eventApplied) {
        model.current.event(
          { ...activeEvent, at: time },
          { holdScale: c.reactionHold, intensity: c.intensity },
        );
        eventApplied = true;
      }
      const frame = model.current.step(time, dt, {
        expression: staticName || (activeEvent ? undefined : c.name),
        intensity: activeEvent ? undefined : c.intensity,
        freeze: !!staticName || c.freeze,
        neutralLock: !!staticName || c.freeze,
        gazeX: c.gaze ? pointer.x : 0,
        gazeY: c.gaze ? pointer.y : 0,
        asleep: !staticName && (activeEvent?.type === "sleep" || activeEvent?.type === "idleStart"),
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        blinkRate: c.blinkRate,
        bubble:
          !staticName && c.talk
            ? {
                text: c.talk,
                start: talkRef.current.start,
                until: talkRef.current.start + Math.max(2500, c.talk.length * 60 + 2000),
                tip: false,
                offer: false,
                accessory: false,
                priority: 1,
              }
            : null,
      });
      if (!staticName) {
        frame.body.x *= c.motion;
        frame.body.y *= c.motion;
        frame.body.roll *= c.motion;
        frame.body.sx = 1 + (frame.body.sx - 1) * c.motion;
        frame.body.sy = 1 + (frame.body.sy - 1) * c.motion;
        frame.hem = frame.hem.map((value) => value * c.motion);
        frame.accessoryTilt *= c.motion;
      }
      if (c.custom && !staticName) {
        frame.pose = structuredClone(c.custom);
        frame.gaze.x = c.custom.gazeX;
        frame.gaze.y = c.custom.gazeY;
        frame.body.roll = c.custom.tilt;
        frame.body.sy = 1 + c.custom.puff - c.custom.sag;
        frame.body.sx = (1 + c.custom.puff) ** 2 / frame.body.sy;
        for (const [i, key] of (["left", "right"] as const).entries())
          for (const shape of eyeShapes)
            frame.eyeMix[i][shape] = shape === c.custom[key].shape ? 1 : 0;
        for (const shape of mouthShapes)
          frame.mouthMix[shape] = shape === c.custom.mouth.shape ? 1 : 0;
      }
      painter.paint(size, dpr, basePose(frame), frame, dark, c.outfit, !staticName && !c.freeze);
    };
    const move = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (controls.freeze) paint(performance.now());
    };
    el.addEventListener("pointermove", move);
    paint(performance.now());
    const stop = staticName || controls.freeze ? () => {} : labClock(paint);
    return () => {
      ended = true;
      stop();
      el.removeEventListener("pointermove", move);
    };
  }, [
    controls.scale,
    controls.intensity,
    controls.outfit.hat,
    controls.outfit.headphones,
    controls.freeze,
    controls.name,
    controls.motion,
    controls.speed,
    controls.reactionHold,
    controls.blinkRate,
    controls.custom,
    controls.talk,
    controls.talkId,
    staticName,
    dark,
    activeEvent,
  ]);
  return (
    <canvas
      ref={canvas}
      style={{ width: 120 * controls.scale, height: 120 * controls.scale }}
      aria-label={
        (staticName || controls.name) + " ghost in " + (dark ? "dark" : "light") + " theme"
      }
    />
  );
}
function InteractionPlayground({
  controls,
  update,
  event,
  setEvent,
}: {
  controls: Controls;
  update: (patch: Partial<Controls>) => void;
  event: GhostEvent | null;
  setEvent: (event: GhostEvent | null) => void;
}) {
  const [dark, setDark] = useState(false);
  const [status, setStatus] = useState("Try a sequence, or grab the ghost below.");
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [demo, setDemo] = useState({ kind: "", serial: 0 });
  const current = useRef(controls);
  current.current = controls;
  const speech = useRef(new SpeechEngine());
  const timers = useRef<number[]>([]);
  const bubbleTimer = useRef(0);
  const scripted = useRef(false);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    startAt: number;
    lastX: number;
    lastY: number;
    lastAt: number;
    moved: boolean;
    longFired: boolean;
    reversals: number;
    direction: number;
    samples: Sample[];
    longTimer: number;
  } | null>(null);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      clearTimeout(bubbleTimer.current);
      if (pointer.current) clearTimeout(pointer.current.longTimer);
    },
    [],
  );
  const clearSequence = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    scripted.current = false;
  };
  const dispatch = (type: GhostEvent["type"], data: Partial<GhostEvent> = {}) => {
    const item: GhostEvent = { type, at: 0, ...data };
    setEvent(item);
    const c = current.current;
    if (type === "accessoryChange" && item.id) {
      if (item.id === "headphones") update({ outfit: { ...c.outfit, headphones: true } });
      else if (item.id === "none") update({ outfit: { hat: "none", headphones: false } });
      else update({ outfit: { ...c.outfit, hat: item.id as Outfit["hat"] } });
    }
    setStatus(type + (item.value ? ` · ${item.value}` : item.id ? ` · ${item.id}` : ""));
    if (!scripted.current) {
      if (type === "throw") setDemo((d) => ({ kind: "throw", serial: d.serial + 1 }));
      else if (type === "shake" || type === "cornerHit" || type === "edgeHit")
        setDemo((d) => ({ kind: "shake", serial: d.serial + 1 }));
      else if (type === "gameStart" && data.pool?.includes("catch"))
        setDemo((d) => ({ kind: "catch", serial: d.serial + 1 }));
      else if (type === "gameStart" && data.pool?.includes("hide"))
        setDemo((d) => ({ kind: "hide", serial: d.serial + 1 }));
      else if (type === "easterEgg" && data.pool?.includes("crown"))
        setDemo((d) => ({ kind: "crown", serial: d.serial + 1 }));
      else if (type === "easterEgg" || (type === "gameStart" && data.pool?.includes("party")))
        setDemo((d) => ({ kind: "party", serial: d.serial + 1 }));
      else if (type === "sleep" || type === "idleStart")
        setDemo((d) => ({ kind: "sleep", serial: d.serial + 1 }));
      else if (type === "poke") setDemo((d) => ({ kind: "poke", serial: d.serial + 1 }));
    }
    const engine = speech.current;
    engine.force = c.forceSpeech;
    const spoke = engine.react(
      {
        ...item,
        at: performance.now(),
        chance: c.speechChance,
        force: c.forceSpeech,
      },
      { dragged: false, asleep: false, picker: false, game: false, visible: true },
    );
    if (spoke && engine.bubble) {
      update({ talk: engine.bubble.text, talkId: Date.now() });
      setStatus(`${type} · “${engine.bubble.text}”`);
      clearTimeout(bubbleTimer.current);
      bubbleTimer.current = window.setTimeout(
        () => {
          update({ talk: "", talkId: Date.now() });
        },
        Math.max(1800, engine.bubble.until - engine.bubble.start),
      );
    } else if (c.forceSpeech) {
      update({ talk: "", talkId: Date.now() });
    }
  };
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;
  useEffect(() => {
    let typed = "";
    let keys: string[] = [];
    const konami = [
      "arrowup",
      "arrowup",
      "arrowdown",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "arrowleft",
      "arrowright",
      "b",
      "a",
    ];
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const key = event.key.toLowerCase();
      keys = [...keys, key].slice(-konami.length);
      if (konami.every((part, index) => keys[index] === part)) {
        keys = [];
        typed = "";
        dispatchRef.current("easterEgg", { pool: "easter.partyStart" });
        return;
      }
      if (event.key.length === 1) {
        typed = (typed + key).slice(-5);
        if (typed.endsWith("boo")) {
          typed = "";
          dispatchRef.current("easterEgg", { pool: "easter.boo" });
        } else if (typed.endsWith("ghost")) {
          typed = "";
          dispatchRef.current("easterEgg", { pool: "easter.partyStart" });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const sequence = (
    name: string,
    steps: { delay: number; type: GhostEvent["type"]; data?: Partial<GhostEvent> }[],
  ) => {
    clearSequence();
    const lower = name.toLowerCase();
    const kind = lower.includes("throw")
      ? "throw"
      : lower.includes("shake")
        ? "shake"
        : lower.includes("poke")
          ? "poke"
          : lower.includes("sleep")
            ? "sleep"
            : lower.includes("catch")
              ? "catch"
              : lower.includes("hide")
                ? "hide"
                : lower.includes("party")
                  ? "party"
                  : lower.includes("crown")
                    ? "crown"
                    : "drag";
    setDemo((d) => ({ kind, serial: d.serial + 1 }));
    scripted.current = true;
    steps.forEach(({ delay, type, data = {} }) => {
      timers.current.push(window.setTimeout(() => dispatch(type, data), delay));
    });
    const duration = Math.max(0, ...steps.map((step) => step.delay)) + 2700;
    timers.current.push(window.setTimeout(() => (scripted.current = false), duration));
  };
  const pokeSteps = [1, 2, 3, 4, 5, 6].map((value, index) => ({
    delay: index * 440,
    type: "poke" as const,
    data: { value },
  }));
  const sequences = [
    {
      label: "Pickup → drag → drop",
      steps: [
        { delay: 0, type: "pickup" as const },
        { delay: 500, type: "dragMove" as const },
        { delay: 1000, type: "heldLong" as const },
        { delay: 1600, type: "release" as const },
        { delay: 2200, type: "rest" as const },
      ],
    },
    {
      label: "Throw → wall → bounce",
      steps: [
        { delay: 0, type: "throw" as const },
        { delay: 450, type: "edgeHit" as const },
        { delay: 850, type: "bounce" as const, data: { value: 1 } },
        { delay: 1200, type: "cornerHit" as const },
        { delay: 1650, type: "bounce" as const, data: { value: 3 } },
        { delay: 2200, type: "rest" as const },
      ],
    },
    {
      label: "Shake → dizzy",
      steps: [
        { delay: 0, type: "pickup" as const },
        { delay: 350, type: "shake" as const },
        { delay: 900, type: "release" as const },
      ],
    },
    { label: "Pokes 1–6", steps: pokeSteps },
    {
      label: "Sleep → wake",
      steps: [
        { delay: 0, type: "sleep" as const },
        { delay: 2100, type: "wake" as const },
      ],
    },
    {
      label: "Catch me",
      steps: [
        { delay: 0, type: "gameStart" as const, data: { pool: "games.catchStart" } },
        { delay: 1700, type: "gameEnd" as const, data: { id: "catchWin", pool: "games.catchWin" } },
      ],
    },
    {
      label: "Hide & seek",
      steps: [
        { delay: 0, type: "gameStart" as const, data: { pool: "games.hideStart" } },
        {
          delay: 1600,
          type: "gameEnd" as const,
          data: { id: "hideFound", pool: "games.hideFound" },
        },
      ],
    },
    {
      label: "Party mode",
      steps: [
        { delay: 0, type: "easterEgg" as const, data: { pool: "easter.partyStart" } },
        { delay: 600, type: "gameStart" as const, data: { pool: "games.partyStart" } },
        { delay: 2200, type: "gameEnd" as const, data: { id: "partyEnd" } },
      ],
    },
  ];
  const groups: { title: string; events: GhostEvent["type"][] }[] = [
    {
      title: "Touch and movement",
      events: [
        "pickup",
        "dragMove",
        "release",
        "throw",
        "edgeHit",
        "cornerHit",
        "bounce",
        "rest",
        "poke",
        "longPress",
        "shake",
        "heldLong",
      ],
    },
    {
      title: "Idle and page awareness",
      events: [
        "idleStart",
        "sleep",
        "wake",
        "themeChange",
        "tabHidden",
        "tabVisible",
        "scrollFast",
        "scrollBottom",
        "pointerHoverGhost",
        "sectionTip",
        "routeEnter",
        "hoverTip",
      ],
    },
    {
      title: "Accessories, games and surprises",
      events: ["accessoryChange", "gameOffer", "gameStart", "gameEnd", "easterEgg"],
    },
  ];
  const send = (type: GhostEvent["type"]) => {
    const data: Partial<GhostEvent> = {};
    if (type === "poke") data.value = 3;
    if (type === "bounce") data.value = 3;
    if (type === "accessoryChange")
      data.id = controls.outfit.headphones ? "headphones" : controls.outfit.hat;
    if (type === "themeChange") data.id = dark ? "dark" : "light";
    if (type === "gameStart") data.pool = "games.catchStart";
    if (type === "gameEnd") {
      data.id = "catchWin";
      data.pool = "games.catchWin";
    }
    if (type === "gameOffer") data.text = ghostLines.offer[0];
    if (type === "sectionTip") data.text = ghostLines.tips.projects;
    if (type === "hoverTip") data.text = "This is a hover tip preview.";
    if (type === "routeEnter") data.text = "A route greeting preview.";
    if (type === "easterEgg") data.pool = "easter.boo";
    dispatch(type, data);
  };
  const pointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).closest("canvas")) return;
    clearSequence();
    const now = performance.now();
    const longTimer = window.setTimeout(() => {
      const p = pointer.current;
      if (p && !p.moved) {
        p.longFired = true;
        dispatch("longPress");
      }
    }, 600);
    pointer.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      startAt: now,
      lastX: e.clientX,
      lastY: e.clientY,
      lastAt: now,
      moved: false,
      longFired: false,
      reversals: 0,
      direction: 0,
      samples: [{ x: e.clientX, y: e.clientY, t: now }],
      longTimer,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    dispatch("pickup");
  };
  const pointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const now = performance.now();
    p.samples.push({ x: e.clientX, y: e.clientY, t: now });
    p.samples = p.samples.filter((sample) => now - sample.t <= ghostConfig.pointer.sampleWindow);
    const dx = e.clientX - p.startX,
      dy = e.clientY - p.startY,
      stepX = e.clientX - p.lastX,
      stepY = e.clientY - p.lastY,
      axis = Math.abs(stepX) >= Math.abs(stepY) ? stepX : stepY;
    if (Math.hypot(dx, dy) > 6) {
      p.moved = true;
      clearTimeout(p.longTimer);
      if (Math.abs(axis) > 4) {
        const direction = Math.sign(axis);
        if (p.direction && direction !== p.direction) p.reversals++;
        p.direction = direction;
      }
      setOffset({ x: dx, y: dy });
      if (p.reversals >= 4) {
        p.reversals = 0;
        dispatch("shake");
      }
    }
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.lastAt = now;
  };
  const pointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    clearTimeout(p.longTimer);
    const now = performance.now();
    p.samples.push({ x: e.clientX, y: e.clientY, t: now });
    const velocity = releaseVelocity(p.samples, now),
      speed = Math.hypot(velocity.x, velocity.y);
    if (!p.moved && !p.longFired) dispatch("poke", { value: 1 });
    else if (speed >= ghostConfig.physics.throwSpeed) dispatch("throw");
    else dispatch("release");
    if (p.moved) timers.current.push(window.setTimeout(() => dispatch("rest"), 500));
    pointer.current = null;
  };
  return (
    <section className="ghost-lab-interactions" aria-labelledby="interaction-heading">
      <h2 id="interaction-heading">Interaction playground</h2>
      <p>
        Drag or tap the ghost, play a sequence, or fire any event. The controls change this lab
        preview only; the portfolio’s live behavior stays as it is.
      </p>
      <div className="ghost-lab-stage-wrap">
        <div
          className="ghost-lab-stage"
          data-theme={dark ? "dark" : "light"}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onDoubleClick={() => setOffset({ x: 0, y: 0 })}
        >
          <div className="ghost-lab-stage-note">Drag me · tap to poke · hold to inspect</div>
          {controls.talk && <div className="ghost-lab-speech">{controls.talk}</div>}
          {event?.type === "gameOffer" && (
            <div className="ghost-lab-offer" role="group" aria-label="Ghost game offer preview">
              <button onClick={() => dispatch("gameStart", { pool: "games.catchStart" })}>
                Catch me
              </button>
              <button onClick={() => dispatch("gameStart", { pool: "games.hideStart" })}>
                Hide &amp; seek
              </button>
              <button onClick={() => dispatch("easterEgg", { pool: "easter.partyStart" })}>
                Party
              </button>
              <button
                onClick={() => {
                  setEvent(null);
                  setStatus("Offer dismissed");
                }}
              >
                Nah
              </button>
            </div>
          )}
          <div
            key={demo.serial}
            className={`ghost-lab-stage-ghost ghost-demo-${demo.kind}`}
            style={{ translate: `${offset.x}px ${offset.y}px` }}
          >
            <Preview
              controls={{ ...controls, scale: 1, freeze: false, custom: null }}
              dark={dark}
              activeEvent={event}
            />
          </div>
          <span className="ghost-lab-stage-status">{status}</span>
        </div>
        <div className="ghost-lab-theme-switch" role="group" aria-label="Preview theme">
          <button aria-pressed={!dark} onClick={() => setDark(false)}>
            Light
          </button>
          <button aria-pressed={dark} onClick={() => setDark(true)}>
            Dark
          </button>
          <button onClick={() => setOffset({ x: 0, y: 0 })}>Reset position</button>
        </div>
      </div>
      <details open>
        <summary>Play interaction sequences</summary>
        <div className="ghost-lab-action-row">
          {sequences.map((demo) => (
            <button key={demo.label} onClick={() => sequence(demo.label, demo.steps)}>
              {demo.label}
            </button>
          ))}
          <button onClick={() => sequence("Poke escalation", pokeSteps)}>Poke escalation</button>
          <button
            onClick={() =>
              sequence("Crown pop", [
                { delay: 0, type: "accessoryChange", data: { id: "crown" } },
                { delay: 900, type: "easterEgg", data: { pool: "easter.crown" } },
                { delay: 1700, type: "accessoryChange", data: { id: "crown" } },
              ])
            }
          >
            Crown pop
          </button>
          <button
            onClick={() =>
              sequence("Accessory changes", [
                ...accessoryIds.map((id, index) => ({
                  delay: index * 700,
                  type: "accessoryChange" as const,
                  data: { id },
                })),
              ])
            }
          >
            Accessory changes
          </button>
        </div>
      </details>
      <details>
        <summary>Fire individual interactions</summary>
        {groups.map((group) => (
          <fieldset key={group.title} className="ghost-lab-event-group">
            <legend>{group.title}</legend>
            {group.events.map((type) => (
              <button
                key={type}
                onClick={() => send(type)}
                title={
                  mapEvent({ type, at: 0 })
                    ? "Shows face and body response"
                    : "Speech or site event"
                }
              >
                {type}
              </button>
            ))}
          </fieldset>
        ))}
        <fieldset className="ghost-lab-event-group">
          <legend>Specific tiers and lines</legend>
          {[1, 2, 3, 4, 5, 6].map((value) => (
            <button key={`poke-${value}`} onClick={() => dispatch("poke", { value })}>
              Poke {value}
            </button>
          ))}
          <button onClick={() => dispatch("rest", { pool: "overText" })}>Dropped over text</button>
          <button onClick={() => dispatch("themeChange", { id: dark ? "dark" : "light" })}>
            Theme response
          </button>
          <button onClick={() => dispatch("gameStart", { pool: "games.catchStart" })}>
            Catch start
          </button>
          <button onClick={() => dispatch("gameStart", { pool: "games.hideStart" })}>
            Hide start
          </button>
          <button onClick={() => dispatch("gameEnd", { id: "catchWin", pool: "games.catchWin" })}>
            Game win
          </button>
          <button onClick={() => dispatch("gameEnd", { id: "hideFound", pool: "games.hideFound" })}>
            Found
          </button>
          <button onClick={() => dispatch("gameEnd", { id: "catchLose", pool: "games.catchLose" })}>
            Catch timeout
          </button>
          <button onClick={() => dispatch("gameEnd", { id: "hideEnd", pool: "games.hideEnd" })}>
            Hide timeout
          </button>
          <button onClick={() => dispatch("easterEgg", { pool: "easter.crown" })}>
            Crown surprise
          </button>
          <button onClick={() => dispatch("easterEgg", { pool: "easter.boo" })}>Boo</button>
          <button onClick={() => dispatch("routeEnter", { pool: "returning.first", chance: 1 })}>
            First visit greeting
          </button>
          <button onClick={() => dispatch("routeEnter", { pool: "returning.again", chance: 1 })}>
            Returning greeting
          </button>
          <button onClick={() => dispatch("routeEnter", { pool: "timeOfDay.night", chance: 1 })}>
            Night comment
          </button>
          <button
            onClick={() =>
              dispatch("easterEgg", {
                text: ghostConfig.specialDates.find((date) => date.month === 10 && date.day === 31)
                  ?.lines[0],
              })
            }
          >
            Halloween
          </button>
          <button
            onClick={() =>
              dispatch("easterEgg", {
                text: ghostConfig.specialDates.find((date) => date.month === 1 && date.day === 1)
                  ?.lines[0],
              })
            }
          >
            New Year
          </button>
        </fieldset>
        <small>
          Reactions run through the same event-to-expression map and speech pools as the portfolio.
          You can also type “boo” or “ghost”, or enter the Konami code outside an input.
        </small>
      </details>
      <details>
        <summary>Tweak interaction feel</summary>
        <div className="ghost-lab-tuning">
          {(
            [
              ["Body response", "motion", 0, 2, 0.05],
              ["Reaction intensity", "intensity", 0, 1, 0.05],
              ["Reaction hold", "reactionHold", 0.4, 3, 0.1],
              ["Animation speed", "speed", 0.25, 2, 0.05],
              ["Blink frequency", "blinkRate", 0.4, 2.5, 0.1],
              ["Quip chance", "speechChance", 0, 1, 0.05],
            ] as const
          ).map(([label, key, min, max, step]) => (
            <label key={key}>
              {label}{" "}
              <output>
                {key === "speechChance"
                  ? `${Math.round(controls[key] * 100)}%`
                  : `${controls[key].toFixed(2)}×`}
              </output>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={controls[key]}
                onChange={(e) => update({ [key]: Number(e.target.value) })}
              />
            </label>
          ))}
          <label>
            Always show a quip{" "}
            <input
              type="checkbox"
              checked={controls.forceSpeech}
              onChange={(e) => update({ forceSpeech: e.target.checked })}
            />
          </label>
          <small>
            Turn this off to test chance and cooldown rules; leave it on for guaranteed line
            previews.
          </small>
          <label>
            Slow playback (0.25×){" "}
            <input
              type="checkbox"
              checked={controls.slow}
              onChange={(e) => update({ slow: e.target.checked })}
            />
          </label>
        </div>
      </details>
    </section>
  );
}
const limits: Record<string, [number, number, number]> = {
  width: [0.2, 1.6, 0.02],
  height: [0.05, 1.6, 0.02],
  tilt: [-30, 180, 1],
  roundness: [0.5, 2, 0.05],
  x: [-6, 6, 0.1],
  y: [-6, 6, 0.1],
  lidTop: [0, 1, 0.02],
  lidAngle: [-0.6, 0.6, 0.02],
  lidBottom: [0, 1, 0.02],
};
function LegacyGhostLab() {
  const [controls, set] = useState<Controls>({
    name: "neutral",
    intensity: 1,
    scale: 1,
    outfit: { hat: "none", headphones: false },
    slow: false,
    freeze: false,
    gaze: true,
    motion: 1,
    speed: 1,
    reactionHold: 1,
    blinkRate: 1,
    speechChance: 1,
    forceSpeech: true,
    talk: "",
    talkId: 0,
    custom: null,
  });
  const [event, setEvent] = useState<GhostEvent | null>(null);
  const [talkText, setTalkText] = useState("Oh! You found my expression lab.");
  const update = (patch: Partial<Controls>) => set((old) => ({ ...old, ...patch }));
  const parameters = controls.custom || expressions[controls.name];
  const parameter = (side: "left" | "right" | "mouth", key: string, value: number | string) => {
    const custom = structuredClone(controls.custom || expressions[controls.name]);
    Object.assign(custom[side], { [key]: value });
    update({ custom, talk: "" });
  };
  return (
    <main className="ghost-lab">
      <a href="/">Back to portfolio</a>
      <h1>Ghost interaction lab</h1>
      <p>
        Try the ghost’s real reaction map, speech pools, accessories and game states. The body and
        neutral eyes use the existing library renderer; static comparisons below are software
        renders.
      </p>
      <div className="ghost-lab-controls">
        <label>
          Expression
          <select
            value={controls.name}
            onChange={(e) => {
              setEvent(null);
              update({ name: e.target.value as Expression, custom: null, talk: "" });
            }}
          >
            {expressionNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Intensity
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={controls.intensity}
            onChange={(e) => update({ intensity: Number(e.target.value) })}
          />
        </label>
        <label>
          Scale
          <select
            value={controls.scale}
            onChange={(e) => update({ scale: Number(e.target.value) })}
          >
            {[1, 2, 4].map((scale) => (
              <option value={scale} key={scale}>
                {scale}×
              </option>
            ))}
          </select>
        </label>
        <label>
          Hat
          <select
            value={controls.outfit.hat}
            onChange={(e) =>
              update({ outfit: { ...controls.outfit, hat: e.target.value as Outfit["hat"] } })
            }
          >
            {accessoryIds
              .filter((id) => id !== "headphones")
              .map((id) => (
                <option key={id}>{id}</option>
              ))}
          </select>
        </label>
        <label>
          Headphones
          <input
            type="checkbox"
            checked={controls.outfit.headphones}
            onChange={(e) =>
              update({ outfit: { ...controls.outfit, headphones: e.target.checked } })
            }
          />
        </label>
        {(["slow", "freeze", "gaze"] as const).map((key) => (
          <label key={key}>
            {key === "slow" ? "0.25× slow motion" : key === "gaze" ? "Follow pointer" : key}
            <input
              type="checkbox"
              checked={controls[key]}
              onChange={(e) => update({ [key]: e.target.checked })}
            />
          </label>
        ))}
      </div>
      <div className="ghost-lab-preview">
        {[false, true].map((dark) => (
          <div key={String(dark)} data-theme={dark ? "dark" : "light"}>
            <Preview controls={controls} dark={dark} activeEvent={event} />
          </div>
        ))}
      </div>
      <InteractionPlayground
        controls={controls}
        update={update}
        event={event}
        setEvent={setEvent}
      />
      <label>
        Talking test
        <input value={talkText} onChange={(e) => setTalkText(e.target.value)} />
      </label>
      <button
        onClick={() => {
          setEvent(null);
          update({ talk: talkText, talkId: controls.talkId + 1, custom: null });
        }}
      >
        Speak sample
      </button>
      <details>
        <summary>Every face parameter</summary>
        <div className="ghost-lab-parameters">
          {(["left", "right"] as const).map((side) => (
            <fieldset key={side}>
              <legend>{side} eye</legend>
              {Object.entries(limits).map(([key, [min, max, step]]) => (
                <label key={key}>
                  {key} {Number(parameters[side][key as keyof Eye]).toFixed(2)}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={Number(parameters[side][key as keyof Eye])}
                    onChange={(e) => parameter(side, key, Number(e.target.value))}
                  />
                </label>
              ))}
              <label>
                shape
                <select
                  value={parameters[side].shape}
                  onChange={(e) => parameter(side, "shape", e.target.value)}
                >
                  {eyeShapes.map((shape) => (
                    <option key={shape}>{shape}</option>
                  ))}
                </select>
              </label>
            </fieldset>
          ))}
          <fieldset>
            <legend>Mouth</legend>
            {Object.entries(parameters.mouth).map(([key, value]) =>
              key === "shape" ? (
                <label key={key}>
                  shape
                  <select
                    value={String(value)}
                    onChange={(e) => parameter("mouth", key, e.target.value)}
                  >
                    {mouthShapes.map((shape) => (
                      <option key={shape}>{shape}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label key={key}>
                  {key} {Number(value).toFixed(2)}
                  <input
                    type="range"
                    min={
                      key === "visibility"
                        ? 0
                        : key === "curve" || key === "skew"
                          ? -1
                          : key === "x"
                            ? -8
                            : 0
                    }
                    max={key === "visibility" || key === "curve" || key === "skew" ? 1 : 24}
                    step=".05"
                    value={Number(value)}
                    onChange={(e) => parameter("mouth", key, Number(e.target.value))}
                  />
                </label>
              ),
            )}
          </fieldset>
          <fieldset>
            <legend>Accents, gaze and posture</legend>
            {(
              [
                "blush",
                "sweat",
                "tear",
                "sparkle",
                "z",
                "gazeX",
                "gazeY",
                "tilt",
                "puff",
                "sag",
              ] as const
            ).map((key) => (
              <label key={key}>
                {key} {parameters[key].toFixed(2)}
                <input
                  type="range"
                  min={key === "gazeX" || key === "gazeY" ? -3 : key === "tilt" ? -12 : 0}
                  max={
                    key === "gazeX" || key === "gazeY"
                      ? 3
                      : key === "tilt"
                        ? 12
                        : key === "puff" || key === "sag"
                          ? 0.1
                          : 1
                  }
                  step=".01"
                  value={parameters[key]}
                  onChange={(e) => {
                    const custom = structuredClone(parameters);
                    custom[key] = Number(e.target.value);
                    update({ custom, talk: "" });
                  }}
                />
              </label>
            ))}
          </fieldset>
        </div>
        <button onClick={() => update({ custom: null })}>Reset parameters</button>
      </details>
      <h2>All expressions at {controls.scale}×</h2>
      <div className="ghost-lab-sheet">
        {expressionNames.map((name) => (
          <article key={name}>
            <h3>{name}</h3>
            <div className="ghost-lab-pair">
              {[false, true].map((dark) => (
                <div key={String(dark)} data-theme={dark ? "dark" : "light"}>
                  <Preview
                    controls={{ ...controls, custom: null, talk: "", gaze: false }}
                    dark={dark}
                    staticName={name}
                  />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
      <h2>Reference checks and sequences</h2>
      <ul>
        <li>
          <a href="/ghost-lab/expressions-dark.png">Dark expression contact sheet</a>
        </li>
        <li>
          <a href="/ghost-lab/expressions-light.png">Light expression contact sheet</a>
        </li>
        <li>
          <a href="/ghost-lab/neutral-dark-320-none.png">
            4× neutral comparison, existing and new renderer
          </a>
        </li>
        {[
          "talking",
          "throw-edge-dizzy",
          "pickup-worried-relieved",
          "poke-escalation",
          "sleep-wake",
        ].map((name) => (
          <li key={name}>
            <a href={"/ghost-lab/" + name + ".png"}>{name}</a>
          </li>
        ))}
      </ul>
    </main>
  );
}


type Scenario = { id: string; category: string; trigger: string; event?: GhostEvent; expression?: Expression; lines: string[] };
const scenarios: Scenario[] = eventNames.map(type => ({id:type,category:"Actions",trigger:"Event: " + type,event:{type,at:0},lines:[]}));
function collectLines(value: unknown, path = "") {
  if (Array.isArray(value)) {
    const lines = value.map(v => typeof v === "string" ? v : v?.text).filter(Boolean) as string[];
    if(lines.length) scenarios.push({id:path,category:"Messages",trigger:path.startsWith("tips.") ? "Section visible for 2 seconds: " + path.slice(5) : "Speech pool: " + path,event:{type:path.startsWith("tips.")?"sectionTip":"routeEnter",pool:path,at:0},lines});
  } else if(typeof value === "string") scenarios.push({id:path,category:"Section tips",trigger:"Section visible: " + path,event:{type:"sectionTip",at:0},lines:[value]});
  else if(value && typeof value === "object") Object.entries(value).forEach(([key,v])=>collectLines(v,path?path+"."+key:key));
}
collectLines(ghostLines);
expressionNames.forEach(expression=>scenarios.push({id:expression,category:"Expressions",trigger:"Expression: " + expression,expression,lines:[]}));
const defaults: Controls = {name:"neutral",intensity:1,scale:1,outfit:{hat:"none",headphones:false},slow:false,freeze:false,gaze:true,motion:1,speed:1,reactionHold:1,blinkRate:1,speechChance:1,forceSpeech:true,talk:"",talkId:0,custom:null};
function ScenarioCard({item,dark}:{item:Scenario;dark:boolean}) {
 const host=useRef<HTMLElement>(null); const [visible,setVisible]=useState(false); const [run,replay]=useState(0); const [line,setLine]=useState(item.lines[0]||""); const [speed,setSpeed]=useState(1);
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"80px"});if(host.current)observer.observe(host.current);return ()=>observer.disconnect();},[]);
 return <article ref={host} className="scenario-card"><div className="scenario-stage">{visible&&<Preview key={run} dark={dark} controls={{...defaults,name:item.expression||"neutral",speed,talk:line,talkId:run}} activeEvent={item.event}/>} {line&&<div className="scenario-speech">{line}</div>}</div><div className="scenario-copy"><small>{item.category}</small><h2>{item.id}</h2><p>{item.trigger}</p><button onClick={()=>replay(n=>n+1)}>Replay</button><details><summary>Text and preview settings</summary>{item.lines.length>0&&<select aria-label="Choose line" value={line} onChange={e=>{setLine(e.target.value);replay(n=>n+1)}}>{item.lines.map(text=><option key={text}>{text}</option>)}</select>}<textarea aria-label="Preview message" value={line} onChange={e=>setLine(e.target.value)}/><label>Playback speed <input type="range" min="0.25" max="2" step="0.25" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label><p>Edits apply to this preview.</p></details></div></article>;
}
export default function GhostLab(){
 const [dark,setDark]=useState(true),[query,setQuery]=useState("");
 useEffect(()=>{document.getElementById("intro")?.remove();document.body.style.overflow="auto";window.__appReady=true;},[]);
 const items=scenarios.filter(item=>(item.id+item.category+item.trigger+item.lines.join(" ")).toLowerCase().includes(query.toLowerCase()));
 return <main className={"scenario-lab"+(dark?" scenario-dark":"")}><header><a href="/">Back to portfolio</a><h1>Ghost moments</h1><p>Every event, expression and speech pool. Replay a moment, read its trigger, and try different lines.</p><input aria-label="Search scenarios" placeholder="Search actions, text or expressions…" value={query} onChange={e=>setQuery(e.target.value)}/><button onClick={()=>setDark(v=>!v)}>{dark?"Light":"Dark"} background</button><p>{items.length} scenarios</p></header><div className="scenario-grid">{items.map(item=><ScenarioCard key={item.category+item.id} item={item} dark={dark}/>)}</div><details><summary>Full interaction playground and advanced controls</summary><LegacyGhostLab/></details></main>;
}
