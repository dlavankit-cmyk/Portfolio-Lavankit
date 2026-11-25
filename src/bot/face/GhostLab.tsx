import { labClock } from "./labClock";
import { useEffect, useRef, useState } from "react";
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
import { eventNames, type GhostEvent } from "../personality/core";
import "./lab.css";
type Controls = {
  name: Expression;
  intensity: number;
  scale: number;
  outfit: Outfit;
  slow: boolean;
  freeze: boolean;
  gaze: boolean;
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
  useEffect(() => {
    if (activeEvent) model.current.event(activeEvent);
  }, [activeEvent]);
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
      ended = false;
    const paint = (now: number) => {
      if (ended || document.hidden) return;
      const c = current.current,
        dt = staticName ? 0 : Math.min(0.05, (now - (last || now)) / 1000) * (c.slow ? 0.25 : 1);
      last = now;
      time += dt * 1000;
      const frame = model.current.step(time, dt, {
        expression: staticName || (activeEvent ? undefined : c.name),
        intensity: c.intensity,
        freeze: !!staticName || c.freeze,
        neutralLock: !!staticName || c.freeze,
        gazeX: c.gaze ? pointer.x : 0,
        gazeY: c.gaze ? pointer.y : 0,
        asleep: !staticName && (activeEvent?.type === "sleep" || activeEvent?.type === "idleStart"),
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        bubble:
          !staticName && c.talk
            ? {
                text: c.talk,
                start: 0,
                until: Math.max(2500, c.talk.length * 60 + 2000),
                tip: false,
                offer: false,
                accessory: false,
                priority: 1,
              }
            : null,
      });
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
export default function GhostLab() {
  const [controls, set] = useState<Controls>({
    name: "neutral",
    intensity: 1,
    scale: 1,
    outfit: { hat: "none", headphones: false },
    slow: false,
    freeze: false,
    gaze: true,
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
  const fire = (type: GhostEvent["type"]) => {
    const item: GhostEvent = {
      type,
      at: 0,
      id:
        type === "accessoryChange"
          ? controls.outfit.hat
          : type === "themeChange"
            ? "dark"
            : undefined,
      value: type === "poke" ? 5 : 3,
      pool:
        type === "easterEgg" ? "easter.boo" : type === "gameStart" ? "games.catchStart" : undefined,
    };
    setEvent({ ...item, at: 0 });
    update({ custom: null, talk: "" });
  };
  return (
    <main className="ghost-lab">
      <a href="/">Back to portfolio</a>
      <h1>Ghost expression lab</h1>
      <p>
        The body and neutral eyes use the existing library renderer. Static comparisons and frame
        strips below are software renders.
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
      <details>
        <summary>Reaction events</summary>
        {eventNames.map((type) => (
          <button key={type} onClick={() => fire(type)}>
            {type}
            {mapEvent({ type, at: 0 }) ? "" : " · no face reaction"}
          </button>
        ))}
        {[
          ...[1, 2, 3, 4, 5, 6].map((value) => ({
            label: "Poke tier " + value,
            type: "poke" as const,
            value,
          })),
          { label: "Soft landing", type: "rest" as const },
          { label: "Over text", type: "rest" as const, pool: "overText" },
          { label: "Light theme", type: "themeChange" as const, id: "light" },
          { label: "Caught", type: "gameEnd" as const, id: "catchWin" },
          { label: "Hide found", type: "gameEnd" as const, id: "hideFound" },
          { label: "Party reaction", type: "easterEgg" as const, pool: "easter.partyStart" },
        ].map(({ label, ...payload }) => (
          <button
            key={label}
            onClick={() => {
              setEvent({ ...payload, at: 0 });
              update({ custom: null, talk: "" });
            }}
          >
            {label}
          </button>
        ))}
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
