import { faceConfig as F } from "./config";
import {
  expressions,
  expressionNames,
  eyeShapes,
  mouthShapes,
  type Expression,
  type ExpressionPose,
  type Eye,
  type EyeShape,
  type MouthShape,
} from "./expressions";
import type { GhostEvent, Bubble } from "../personality/core";

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export class Spring {
  value: number;
  velocity = 0;
  constructor(
    value = 0,
    readonly min = -Infinity,
    readonly max = Infinity,
  ) {
    this.value = value;
  }
  step(target: number, dt: number, settle = F.fastSpring) {
    target = Math.max(this.min, Math.min(this.max, target));
    const w = 6 / settle,
      t = Math.min(F.maxStep, Math.max(0, dt)),
      d = this.value - target,
      c = this.velocity + w * d,
      e = Math.exp(-w * t);
    this.value = Math.max(this.min, Math.min(this.max, target + (d + c * t) * e));
    this.velocity = (this.velocity - w * c * t) * e;
    if (this.value === this.min || this.value === this.max) this.velocity = 0;
    return this.value;
  }
}
export class Blink {
  next: number;
  start = -Infinity;
  private double = false;
  constructor(private random = seeded(F.defaultSeed)) {
    this.next = this.interval();
  }
  private interval() {
    return F.blinkMin + this.random() * (F.blinkMax - F.blinkMin);
  }
  sample(now: number, sleepy = false, asleep = false) {
    if (asleep) return 1;
    const speed = sleepy ? 2 : 1,
      close = F.blinkClose * speed,
      open = F.blinkOpen * speed;
    if (now >= this.next) {
      this.start = now;
      this.double = this.random() < F.doubleChance;
      this.next = now + close + open + (this.double ? F.doubleGap : this.interval());
    }
    const elapsed = now - this.start;
    if (elapsed < 0) return 0;
    if (elapsed < close) return elapsed / close;
    if (elapsed < close + open) return 1 - (elapsed - close) / open;
    return 0;
  }
}
export function talkSample(
  text: string,
  start: number,
  until: number,
  now: number,
  seed = F.defaultSeed,
) {
  const active = now - start,
    span = Math.max(0, until - start),
    duration = Math.max(0, span - F.mouthHold - F.mouthFade);
  const per = Math.max(1, duration / Math.max(1, text.length));
  const end = Math.min(duration, text.length * per);
  const visibility =
    active < 0
      ? 0
      : active < F.mouthFade
        ? active / F.mouthFade
        : active <= end + F.mouthHold
          ? 1
          : Math.max(0, 1 - (active - end - F.mouthHold) / F.mouthFade);
  const index = Math.floor(Math.max(0, active) / per),
    char = active < end ? text[index] || "" : "";
  const random = seeded(seed + index * 7919);
  const vowel = /[aeiouy]/i.test(char),
    accent = /[!?]/.test(char),
    quiet = /[\s.,;:…—-]/.test(char) || !char;
  return {
    visibility,
    width: quiet ? 6 : vowel ? 10 + random() * 2 : accent ? 11 : 7 + random() * 2,
    height: quiet ? 0.1 : vowel ? 5 + random() * 2 : accent ? 8 : 2 + random() * 2,
    accent: accent ? 1 : 0,
    question: char === "?" ? 1 : 0,
  };
}
export type Reaction = {
  expression: Expression;
  then?: Expression;
  gesture: string;
  intensity: number;
  hold: number;
};
const reaction = (expression: Expression, gesture = "hop", then?: Expression): Reaction => ({
  expression,
  gesture,
  then,
  intensity: 1,
  hold: F.reactionHold,
});
export function mapEvent(e: GhostEvent): Reaction | null {
  switch (e.type) {
    case "pickup":
      return reaction("worried", "shiver");
    case "dragMove":
      return null;
    case "heldLong":
      return reaction("sad", "sag", "dizzy");
    case "shake":
      return reaction("dizzy", "wobble");
    case "throw":
      return reaction("excited", "stretch", "surprised");
    case "edgeHit":
      return reaction("ouch", "squash");
    case "cornerHit":
      return reaction("ouch", "doubleSquash", "annoyed");
    case "bounce":
      return (e.value || 0) >= 3 ? reaction("dizzy", "rattle") : null;
    case "rest":
      return e.pool === "overText" ? reaction("embarrassed", "shrink") : reaction("proud", "puff");
    case "poke":
      return (e.value || 0) >= 6
        ? reaction("annoyed", "turnAway", "sad")
        : (e.value || 0) === 5
          ? reaction("annoyed", "no")
          : reaction("surprised", (e.value || 0) > 2 ? "hop" : "squash", "happy");
    case "longPress":
      return reaction("suspicious", "leanBack");
    case "pointerHoverGhost":
      return reaction("smug", "leanBack");
    case "idleStart":
    case "sleep":
      return reaction("sleepy", "sag");
    case "wake":
      return reaction("surprised", "hop", "embarrassed");
    case "themeChange":
      return e.id === "dark" ? reaction("smug", "nod") : reaction("suspicious", "no", "annoyed");
    case "tabVisible":
      return reaction("happy", "nod");
    case "scrollFast":
      return reaction("scared", "shiver", "dizzy");
    case "scrollBottom":
      return reaction("proud", "puff");
    case "accessoryChange":
      return reaction(
        (
          {
            crown: "proud",
            party: "excited",
            beret: "smug",
            beanie: "surprised",
            headphones: "happy",
            none: "embarrassed",
          } as Record<string, Expression>
        )[e.id || ""] || "happy",
        "shimmy",
      );
    case "sectionTip":
    case "hoverTip":
      return reaction("curious", "peek");
    case "gameStart":
      if (e.pool?.includes("catchFlee")) return reaction("scared", "shiver", "smug");
      return e.pool?.includes("catch")
        ? reaction("determined", "lean")
        : e.pool?.includes("hide")
          ? reaction("suspicious", "peek")
          : reaction("laugh", "hop", "excited");
    case "gameEnd":
      return e.pool?.includes("hideFound") || e.id === "hideFound"
        ? reaction("embarrassed", "shimmy", "laugh")
        : e.pool?.includes("catchWin") || e.id === "catchWin"
          ? reaction("surprised", "hop", "laugh")
          : reaction("proud", "puff");
    case "easterEgg":
      return e.pool?.includes("boo")
        ? reaction("panicking", "shiver")
        : e.pool?.includes("crown")
          ? reaction("panicking", "hop", "relieved")
          : reaction("laugh", "hop", "excited");
    case "release":
      return reaction("relieved", "nod");
    case "routeEnter":
    case "gameOffer":
    case "tabHidden":
      return null;
  }
}
export type Weights = Record<Expression, number>;
export type FaceFrame = {
  pose: ExpressionPose;
  weights: Weights;
  eyeMix: Record<EyeShape, number>[];
  mouthMix: Record<MouthShape, number>;
  blink: number;
  gaze: { x: number; y: number };
  talk: ReturnType<typeof talkSample>;
  body: { x: number; y: number; roll: number; sx: number; sy: number };
  hem: number[];
  accessoryTilt: number;
  name: Expression;
};
const numericEye = [
  "width",
  "height",
  "tilt",
  "roundness",
  "x",
  "y",
  "lidTop",
  "lidAngle",
  "lidBottom",
] as const;
const numericMouth = ["visibility", "width", "height", "curve", "skew", "x", "y"] as const;
const extras = [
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
] as const;
export function blend(weights: Weights) {
  const base = structuredClone(expressions.neutral);
  const eyes = [{} as Record<EyeShape, number>, {} as Record<EyeShape, number>],
    mouth = {} as Record<MouthShape, number>;
  for (const shape of eyeShapes) {
    eyes[0][shape] = 0;
    eyes[1][shape] = 0;
  }
  for (const shape of mouthShapes) mouth[shape] = 0;
  for (const key of extras) base[key] = 0;
  for (const side of ["left", "right"] as const) for (const key of numericEye) base[side][key] = 0;
  for (const key of numericMouth) base.mouth[key] = 0;
  for (const name of expressionNames) {
    const w = weights[name] || 0,
      p = expressions[name];
    for (const key of extras) base[key] += p[key] * w;
    for (const [index, side] of (["left", "right"] as const).entries()) {
      for (const key of numericEye) base[side][key] += p[side][key] * w;
      eyes[index][p[side].shape] += w;
    }
    for (const key of numericMouth) base.mouth[key] += p.mouth[key] * w;
    mouth[p.mouth.shape] += w;
  }
  return { pose: base, eyes, mouth };
}
export class FaceModel {
  readonly springs = Object.fromEntries(
    expressionNames.map((n) => [n, new Spring(n === "neutral" ? 1 : 0, 0, 1)]),
  ) as Record<Expression, Spring>;
  readonly blink: Blink;
  name: Expression = "neutral";
  intensity = 1;
  gesture = "";
  start = 0;
  until = 0;
  then: Expression | undefined;
  private random: () => number;
  private nextMicro = 0;
  private period = 3500;
  private accessory = new Spring();
  private lean = new Spring(0, -12, 12);
  private bodyY = new Spring();
  private sx = new Spring(1, 0.75, 1.25);
  private sy = new Spring(1, 0.75, 1.25);
  private gazeX = new Spring(0, -F.gazeClamp * F.parallax, F.gazeClamp * F.parallax);
  private gazeY = new Spring(0, -F.gazeClamp * F.parallax, F.gazeClamp * F.parallax);
  constructor(seed = F.defaultSeed) {
    this.random = seeded(seed);
    this.blink = new Blink(this.random);
    this.period = F.bobMin + this.random() * (F.bobMax - F.bobMin);
    this.nextMicro = F.microMin + this.random() * (F.microMax - F.microMin);
  }
  set(
    name: Expression,
    now: number,
    intensity = 1,
    hold = F.reactionHold,
    gesture = "",
    then?: Expression,
  ) {
    this.name = name;
    this.intensity = Math.max(0, Math.min(1, intensity));
    this.start = now;
    this.until = now + hold;
    this.gesture = gesture;
    this.then = then;
  }
  event(e: GhostEvent, tuning: { holdScale?: number; intensity?: number } = {}) {
    const r = mapEvent(e);
    if (r)
      this.set(
        r.expression,
        e.at,
        r.intensity * (tuning.intensity ?? 1),
        r.hold * (tuning.holdScale ?? 1),
        r.gesture,
        r.then,
      );
  }
  step(
    now: number,
    dt: number,
    input: {
      gazeX?: number;
      gazeY?: number;
      velocity?: number;
      dragged?: boolean;
      asleep?: boolean;
      reduced?: boolean;
      freeze?: boolean;
      neutralLock?: boolean;
      bubble?: Bubble | null;
      expression?: Expression;
      intensity?: number;
      blinkRate?: number;
    } = {},
  ): FaceFrame {
    if (
      !input.freeze &&
      !input.expression &&
      !input.asleep &&
      now > this.until &&
      this.name !== "neutral"
    ) {
      if (this.then) {
        const then = this.then;
        this.then = undefined;
        this.set(then, now, 0.8, F.moodHold, this.gesture === "turnAway" ? "turnAway" : "");
      } else this.set("neutral", now, 1, 0);
    }
    if (
      !input.freeze &&
      !input.expression &&
      !input.neutralLock &&
      this.name === "neutral" &&
      now >= this.nextMicro
    ) {
      this.nextMicro = now + F.microMin + this.random() * (F.microMax - F.microMin);
      this.set(
        (["curious", "sleepy", "smug"] as const)[Math.floor(this.random() * 3)],
        now,
        0.25,
        F.moodHold,
      );
      this.period = F.bobMin + this.random() * (F.bobMax - F.bobMin);
    }
    const requested =
        input.expression || (input.dragged && this.name === "neutral" ? "worried" : this.name),
      meta = input.bubble?.expression;
    const sleepVisual =
      !!input.asleep &&
      (this.name === "sleepy" || this.name === "neutral" || now - this.start >= 400);
    const chosen = sleepVisual
      ? "sleepy"
      : meta && expressionNames.includes(meta as Expression)
        ? (meta as Expression)
        : requested;
    const requestedIntensity = input.intensity ?? input.bubble?.intensity ?? this.intensity;
    const intensity = Number.isFinite(requestedIntensity)
      ? Math.max(0, Math.min(1, requestedIntensity))
      : 1;
    const weights = {} as Weights;
    let sum = 0;
    for (const name of expressionNames) {
      const target = name === chosen ? intensity : name === "neutral" ? 1 - intensity : 0;
      const value = input.freeze
        ? target
        : this.springs[name].step(
            target,
            dt,
            input.reduced ? 0.12 : this.gesture ? F.fastSpring : F.moodSpring,
          );
      weights[name] = value;
      sum += value;
    }
    for (const name of expressionNames) weights[name] /= sum || 1;
    const mixed = blend(weights),
      p = mixed.pose;
    const drift =
      input.freeze || input.neutralLock
        ? 0
        : Math.sin(now * 0.00083) * 0.14 + Math.sin(now * 0.0017) * 0.08;
    const tx = Math.max(
      -F.gazeClamp * F.parallax,
      Math.min(
        F.gazeClamp * F.parallax,
        ((input.gazeX || 0) * F.gazeClamp + p.gazeX + drift) * F.parallax,
      ),
    );
    const ty = Math.max(
      -F.gazeClamp * F.parallax,
      Math.min(
        F.gazeClamp * F.parallax,
        ((input.gazeY || 0) * F.gazeClamp + p.gazeY + drift) * F.parallax,
      ),
    );
    const gaze = {
      x: input.freeze ? tx : this.gazeX.step(tx, dt),
      y: input.freeze ? ty : this.gazeY.step(ty, dt),
    };
    const talking = input.bubble
      ? talkSample(input.bubble.text, input.bubble.start, input.bubble.until, now)
      : { visibility: 0, width: 6, height: 0, accent: 0, question: 0 };
    const blink = input.freeze
      ? sleepVisual
        ? 1
        : 0
      : this.blink.sample(
          now * Math.max(0.1, input.blinkRate ?? 1),
          chosen === "sleepy",
          sleepVisual,
        );
    const elapsed = now - this.start,
      u = Math.max(0, Math.min(1, elapsed / F.gestureTime)),
      pulse = Math.sin(Math.PI * u),
      decay = 1 - u;
    let y = 0,
      scaleY = 1 + p.puff - p.sag,
      roll = p.tilt,
      x = 0;
    if (!input.reduced && !input.freeze) {
      y = Math.sin((now / this.period) * Math.PI * 2) * 100 * F.bobHeight;
      scaleY += Math.sin((now / this.period) * Math.PI * 4) * F.breath;
      if (this.gesture === "hop") {
        y += u < 0.18 ? (u / 0.18) * 2 : -Math.sin(((u - 0.18) / 0.82) * Math.PI) * 8;
      }
      if (this.gesture === "squash" || this.gesture === "doubleSquash")
        scaleY -=
          Math.abs(Math.sin(u * Math.PI * (this.gesture === "doubleSquash" ? 2 : 1))) * 0.12;
      if (this.gesture === "stretch") scaleY += pulse * 0.1;
      if (this.gesture === "sag") y += pulse * 3;
      if (this.gesture === "puff") y -= pulse * 3;
      if (this.gesture === "no") roll += Math.sin(u * Math.PI * 4) * 6 * decay;
      if (this.gesture === "nod") scaleY -= Math.abs(Math.sin(u * Math.PI * 4)) * 0.05 * decay;
      if (this.gesture === "shiver") {
        x += Math.sin(elapsed * 0.12) * 0.5 * decay;
      }
      if (this.gesture === "wobble" || this.gesture === "rattle")
        roll += Math.sin(u * Math.PI * 6) * 15 * decay;
      if (this.gesture === "shimmy") roll += Math.sin(u * Math.PI * 4) * 4 * decay;
      if (this.gesture === "leanBack" || this.gesture === "peek") roll += pulse * 6;
      if (this.gesture === "turnAway") gaze.x -= 3 * pulse;
      if (this.gesture === "shrink") scaleY -= pulse * 0.03;
      if (input.dragged) {
        x += Math.sin((now * Math.PI * 2) / 70) * 0.6;
        roll += Math.sin((now * Math.PI * 2) / 70) * 0.4;
      }
      y -= talking.accent * 2;
    }
    const leanTarget = input.reduced
      ? 0
      : Math.max(
          -F.leanMax,
          Math.min(F.leanMax, (-(input.velocity || 0) / F.leanSpeed) * F.leanMax),
        ) + roll;
    const body = {
      x: input.reduced ? 0 : x,
      y: input.reduced ? 0 : this.bodyY.step(y, dt, F.moodSpring),
      roll: input.reduced ? 0 : this.lean.step(leanTarget, dt, F.moodSpring),
      sx: input.reduced ? 1 : this.sx.step((1 + p.puff) ** 2 / Math.max(0.8, scaleY), dt),
      sy: input.reduced ? 1 : this.sy.step(scaleY, dt),
    };
    const hem = Array.from({ length: 3 }, (_, i) =>
      input.reduced || input.freeze || input.neutralLock
        ? 0
        : Math.sin(now * 0.002 + i * 2.1) *
          (F.hemAmplitude +
            (Math.abs(input.velocity || 0) / F.leanSpeed) * F.hemMoving +
            (chosen === "scared" || chosen === "panicking" ? F.hemScared : 0)),
    );
    return {
      pose: p,
      weights,
      eyeMix: mixed.eyes,
      mouthMix: mixed.mouth,
      blink,
      gaze,
      talk: talking,
      body,
      hem,
      accessoryTilt:
        input.reduced || input.freeze
          ? 0
          : Math.max(
              -F.accessoryLimit,
              Math.min(
                F.accessoryLimit,
                this.accessory.step(body.roll, dt, F.accessoryLag) - body.roll,
              ),
            ),
      name: chosen,
    };
  }
}
