import { contour, soleDepth, contactShift } from "./illustration/flex";
import type { Angles, Character } from "./illustration/model";
import { peter } from "./illustration/peter";
import { spider } from "./illustration/spider";

export const STATES = [
  "hero",
  "tuck",
  "wall",
  "greet",
  "curious",
  "look-around",
  "look-up",
  "descend",
  "hang",
  "wave",
  "clock",
  "swing",
  "landing",
  "hi",
  "change",
  "exit",
  "enter",
  "idle",
  "walk",
  "sit",
  "stand",
  "drag",
  "drop",
  "return",
] as const;
export type MascotState = (typeof STATES)[number];
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const rad = Math.PI / 180;
const cycle = (n: number) => n - Math.floor(n);

// Each value is an offset from the illustrated rest pose, in local degrees.
export const limits: Record<string, number> = {
  pelvis: 10,
  torso: 16,
  neck: 5,
  head: 14,
  shoulderL: 155,
  shoulderR: 155,
  elbowL: 135,
  elbowR: 135,
  wristL: 48,
  wristR: 48,
  hipL: 98,
  hipR: 98,
  kneeL: 134,
  kneeR: 134,
  ankleL: 110,
  ankleR: 110,
  hair: 3,
  tuft: 5,
  profileL: 1,
  profileR: 1,
  toeL: 40,
  toeR: 40,
  bag: 6,
  pendant: 14,
};
export interface Frame {
  angles: Angles;
  dx: number;
  dy: number;
  blink: number;
  gaze: number;
  squash: number;
  fingers: number;
  pulse: number;
}
export function still(): Frame {
  return { angles: {}, dx: 0, dy: 0, blink: 1, gaze: 0, squash: 0, fingers: 0, pulse: 0 };
}
type Key = [number, number];
function keys(t: number, points: Key[]) {
  for (let i = 1; i < points.length; i++) {
    const [end, b] = points[i],
      [start, a] = points[i - 1];
    if (t <= end) return a + (b - a) * smooth((t - start) / (end - start));
  }
  return points[points.length - 1][1];
}
function mix(a: Angles, b: Angles, t: number): Angles {
  const result: Angles = { ...a };
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    result[key] = (a[key] || 0) + ((b[key] || 0) - (a[key] || 0)) * t;
  }
  return result;
}
const reach: Angles = {
  shoulderR: -76,
  elbowR: -127,
  wristR: 14,
  shoulderL: 17,
  elbowL: 7,
  hipL: 19,
  kneeL: -29,
  hipR: -12,
  kneeR: 33,
  torso: 4,
  head: -5,
};
const crouch: Angles = {
  hipL: 54,
  kneeL: -99,
  ankleL: 43,
  hipR: 33,
  kneeR: -65,
  ankleR: 34,
  torso: 12,
  head: -7,
  shoulderL: -12,
  shoulderR: 21,
};
const seated: Angles = {
  hipL: 73,
  kneeL: -103,
  ankleL: 28,
  hipR: 64,
  kneeR: -112,
  ankleR: 46,
  torso: 8,
  head: -5,
  shoulderR: 23,
  elbowR: -19,
  shoulderL: 20,
  elbowL: -26,
};
const suspended: Angles = {
  shoulderR: -61,
  elbowR: -71,
  wristR: 24,
  shoulderL: 9,
  elbowL: -10,
  hipL: 11,
  kneeL: -21,
  hipR: -7,
  kneeR: -11,
  head: -6,
  torso: 4,
};
export const stride = 440; // Reference-image units per two footfalls.
const armSwing: Key[] = [
  [0, -9],
  [0.16, -12],
  [0.48, 8],
  [0.66, 12],
  [1, -9],
];
const bob: Key[] = [
  [0, 0],
  [0.17, 8],
  [0.5, 0],
  [0.77, -7],
  [1, 0],
];

const soles = Object.fromEntries(
  [peter, spider].flatMap((art, i) =>
    ["L", "R"].map((side) => {
      const part = art.layers.flat().find((p) => p.bone === "ankle" + side)!;
      return [
        (i ? "spider" : "peter") + side,
        [part.shape, ...(part.marks || []).filter((m) => m[0] === "area").map((m) => m[3])].map(
          contour,
        ),
      ];
    }),
  ),
) as Record<string, ReturnType<typeof contour>[]>;
export function footDepth(c: Character, side: string, profile: number, toe: number, roll: number) {
  return (
    Math.max(...soles[c + side].map((path) => soleDepth(path, side, profile, toe, roll))) +
    (c === "peter" ? peter : spider).line * 0.5
  );
}
const rollKeys: Key[] = [
  [0, -20],
  [0.12, 0],
  [0.34, 0],
  [0.54, 30],
  [0.73, 10],
  [0.92, -2],
  [1, -20],
];
const toeKeys: Key[] = [
  [0, 0],
  [0.34, 0],
  [0.54, 34],
  [0.68, 8],
  [0.9, 0],
  [1, 0],
];
const rollTables = new Map<string, number[]>();
function stanceOffset(c: Character, side: string, u: number) {
  const id = c + side,
    orient = side === "L" ? -1 : 1;
  let table = rollTables.get(id);
  if (!table) {
    table = [0];
    for (let i = 0; i < 108; i++) {
      const a = i / 200,
        b = (i + 1) / 200;
      table.push(
        table[i] +
          contactShift(
            soles[id],
            side,
            -orient * keys(a, toeKeys),
            orient * keys(a, rollKeys),
            -orient * keys(b, toeKeys),
            orient * keys(b, rollKeys),
          ),
      );
    }
    rollTables.set(id, table);
  }
  if (u >= 0.54)
    return (
      (table[108] - table[40]) * (1 - smooth((u - 0.54) / 0.46)) -
      table[40] * smooth((u - 0.54) / 0.46)
    );
  const t = u * 200,
    i = Math.floor(t);
  return table[i] + (table[i + 1] - table[i]) * (t - i) - table[40];
}
export const ground = { peter: 1140, spider: 970 };
function gait(f: Frame, phase: number, dir: number, character: Character, age: number) {
  const step = cycle(phase * 2);
  f.dy = (character === "spider" ? 46 : 31) + keys(step, bob);
  f.dx = keys(cycle(phase), [
    [0, -5],
    [0.25, 5],
    [0.54, 6],
    [0.76, -4],
    [1, -5],
  ]);
  for (const side of ["L", "R"] as const) {
    const u = cycle(phase + (side === "L" ? 0 : 0.5));
    const stance = 0.54,
      v = clamp((u - stance) / (1 - stance));
    const fore = dir * stride * stance * (u < stance ? 0.5 - u / stance : smooth(v) - 0.5);
    const raise = keys(v, [
      [0, 0],
      [0.29, 31],
      [0.57, 48],
      [0.82, 21],
      [1, 0],
    ]);
    const bones = character === "peter" ? peter.bones : spider.bones;
    const [, ax, ay] = bones["knee" + side],
      [, bx, by] = bones["ankle" + side];
    const l1 = Math.hypot(ax, ay),
      l2 = Math.hypot(bx, by);
    const orient = side === "L" ? -1 : 1,
      entry = smooth(age / 0.15);
    const roll = keys(u, rollKeys) * entry;

    f.angles["toe" + side] = -orient * keys(u, toeKeys) * entry;
    f.angles["profile" + side] = entry;
    const tx = (ax + bx) * 0.45 + fore - f.dx + entry * stanceOffset(character, side, u),
      ty =
        ground[character] -
        bones.pelvis[2] -
        bones["hip" + side][2] -
        f.dy -
        raise -
        footDepth(character, side, entry, f.angles["toe" + side]!, orient * roll);
    const k =
      -dir * Math.acos(clamp((tx * tx + ty * ty - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1));
    const upper = Math.atan2(ty, tx) - Math.atan2(l2 * Math.sin(k), l1 + l2 * Math.cos(k));
    const hip = (upper - Math.atan2(ay, ax)) / rad,
      knee = k / rad + (Math.atan2(ay, ax) - Math.atan2(by, bx)) / rad;
    f.angles["hip" + side] = hip;
    f.angles["knee" + side] = knee;
    f.angles["ankle" + side] = -hip - knee + orient * roll;
    f.angles["shoulder" + side] = dir * keys(cycle(u - 0.06), armSwing);
    f.angles["elbow" + side] = dir * keys(cycle(u - 0.1), armSwing) * 0.38;
  }
  f.angles.torso =
    dir *
    keys(cycle(phase), [
      [0, -2],
      [0.35, 2.4],
      [0.67, -1],
      [1, -2],
    ]);
  f.angles.head = -(f.angles.torso || 0) * 0.6;
}
export function poseFor(
  character: Character,
  state: MascotState,
  age: number,
  phase = 0,
  direction = 1,
  look = 0,
  clock = age,
): Frame {
  const f = still(),
    breath = keys(cycle(clock / 3.7), [
      [0, 0],
      [0.42, 1],
      [0.62, 0.8],
      [1, 0],
    ]);
  // Uneven blink and weight-shift intervals repeat deterministically for scrubbing.
  const t = cycle(clock / 18.4) * 18.4;
  for (const start of [2.8, 8.36, 12.12, 17.63])
    if (t >= start && t < start + 0.19)
      f.blink = keys(t - start, [
        [0, 1],
        [0.065, 0.06],
        [0.1, 0.06],
        [0.19, 1],
      ]);
  const sway = keys(cycle(clock / 17) * 17, [
    [0, 0],
    [3.7, 0],
    [4.4, 1],
    [10, 1],
    [10.8, -0.7],
    [16, -0.7],
    [17, 0],
  ]);
  if (state === "hero") return f;
  if (["enter", "walk", "return"].includes(state)) gait(f, phase, direction, character, age);
  if (["descend", "hang", "wave", "clock"].includes(state)) {
    f.angles = { ...reach };
    f.angles.head =
      -5 +
      keys(cycle(clock / 6.8), [
        [0, 0],
        [0.28, 0],
        [0.36, 4],
        [0.65, 4],
        [0.74, -1],
        [1, 0],
      ]);
    if (state === "wave") {
      f.angles.shoulderL = 72;
      f.angles.elbowL = 60;
      f.angles.wristL = keys(cycle(age / 0.65), [
        [0, -12],
        [0.4, 17],
        [1, -12],
      ]);
    }
    if (state === "clock") {
      f.angles.shoulderL = -41;
      f.angles.elbowL = -54;
      f.angles.head = 10;
    }
  }
  if (state === "swing" || state === "drop" || state === "exit") {
    f.angles = mix(
      state === "drop" ? suspended : reach,
      { ...reach, shoulderL: 42, hipL: 27, kneeL: -57, hipR: -21, kneeR: 42, head: 3 },
      smooth(age / 0.24),
    );
    if (state === "drop") {
      f.angles.shoulderR = -23;
      f.angles.elbowR = -31;
      f.fingers = 1;
    }
  }
  if (state === "hi" || state === "change")
    f.angles = { head: state === "hi" ? -4 : 6, torso: state === "hi" ? -1 : 2 };
  if (state === "landing") {
    const impact = keys(age, [
      [0, 0.2],
      [0.055, 1],
      [0.15, 0.12],
      [0.23, 0],
    ]);
    f.angles = mix({}, crouch, impact);
    f.squash = impact * 0.1;
    f.dy = impact * (character === "peter" ? 67 : 40);
  }
  if (state === "sit" || state === "stand") {
    const u = state === "sit" ? smooth(age / 0.72) : 1 - smooth(age / 0.7);
    f.angles = mix({}, seated, u);
    f.angles.torso =
      (f.angles.torso || 0) +
      keys(age, [
        [0, 0],
        [0.18, 6],
        [0.65, 0],
      ]);
    f.angles.ankleR = (f.angles.ankleR || 0) + u * breath * 4;
    f.dy = u * 175;
  }
  if (state === "drag") {
    f.angles = { ...suspended };
    const kick = keys(age, [
      [0, -14],
      [0.18, 17],
      [0.39, -6],
      [0.68, 3],
      [0.94, 0],
    ]);
    f.angles.hipL = 11 + kick;
    f.angles.hipR = -7 - kick * 0.7;
    f.fingers = smooth((age - 0.18) / 0.12);
    f.pulse = age > 0.26 && age < 0.66 ? (age - 0.26) / 0.4 : 0;
  }
  if (state === "greet" || (state === "hi" && character === "spider")) {
    const beat = keys(cycle(age / 0.72), [
      [0, -9],
      [0.48, 13],
      [1, -9],
    ]);
    Object.assign(f.angles, { shoulderR: -68, elbowR: -100, wristR: beat, head: -7, torso: -4 });
    f.fingers = 0.9;
  }
  if (state === "curious" || state === "change") {
    Object.assign(f.angles, {
      head: 10,
      torso: 6,
      shoulderL: 32,
      elbowL: 97,
      wristL: -22,
      shoulderR: -14,
    });
  }
  if (character === "peter" && ["walk", "return", "enter"].includes(state)) {
    f.angles.shoulderR = (f.angles.shoulderR || 0) * 1.5 - 11;
    f.angles.elbowR = (f.angles.elbowR || 0) - 22;
  }
  f.angles.torso = (f.angles.torso || 0) + breath * 0.55 + sway * 0.8;
  f.angles.head = (f.angles.head || 0) + clamp(look, -1, 1) * 3.7 - breath * 0.5;
  f.gaze = clamp(look, -1, 1) * 5 + (state === "curious" ? -5 : state === "greet" ? 3 : 0);

  const scan = keys(cycle(age / 3.4), [
    [0, -1],
    [0.28, -1],
    [0.52, 1],
    [0.83, 1],
    [1, -1],
  ]);
  if (state === "look-around" || state === "hang" || state === "idle") {
    const amount = state === "idle" ? 0.65 : 1;
    f.gaze += scan * 8 * amount;
    f.angles.head = (f.angles.head || 0) + scan * 7 * amount;
    f.angles.neck = scan * 2;
  }
  if (state === "look-up" || state === "descend" || state === "drag") {
    f.angles.head = -10;
    f.angles.neck = -3;
    f.gaze -= 6;
  }
  if (character === "spider" && (state === "change" || state === "clock")) f.blink *= 0.69;
  f.angles.tuft = 1.4 * Math.sin(clock * 2.26) + 0.8 * Math.sin(clock * 3.41);
  if (state === "tuck") {
    const push = keys(age, [
      [0, 0],
      [0.22, 1],
      [0.5, 0.64],
      [0.76, 1],
      [1, 0.68],
      [1.18, 1],
      [1.52, 0],
    ]);
    Object.assign(f.angles, {
      shoulderR: -23 * push,
      elbowR: -91 * push,
      wristR: -28 * push,
      head: 8 * push,
      bag: 3 * push,
    });
  }
  if (state === "sit") f.angles.profileL = f.angles.profileR = -0.35;
  if (state === "wall")
    Object.assign(f.angles, {
      shoulderL: 74,
      elbowL: 62,
      shoulderR: -83,
      elbowR: -87,
      hipL: 44,
      kneeL: -62,
      head: -8,
    });
  f.angles.pendant = -(f.angles.torso || 0) * 1.3;
  f.angles.bag = -(f.angles.torso || 0) * 0.34;
  f.angles.hair =
    -(f.angles.head || 0) * 0.15 + 0.55 * Math.sin(clock * 2.1) + 0.4 * Math.sin(clock * 3.13);
  for (const k of Object.keys(f.angles)) f.angles[k] = clamp(f.angles[k]!, -limits[k], limits[k]);
  return f;
}
// Exact solution of a critically damped spring with a fixed target over dt.
export class Motion {
  value = still();
  private speeds: Record<string, number> = {};
  private initial = true;
  next(target: Frame, dt: number, walking = false, staticPose = false) {
    if (this.initial || staticPose) {
      this.value = target;
      this.speeds = {};
      this.initial = false;
      return target;
    }
    const a = this.value.angles;
    const follow = (key: string, from: number, to: number, omega: number) => {
      const delta = from - to,
        v = this.speeds[key] || 0,
        b = v + omega * delta,
        e = Math.exp(-omega * dt);
      this.speeds[key] = (v - omega * b * dt) * e;
      return to + (delta + b * dt) * e;
    };
    for (const key of Object.keys(limits)) {
      const fixedFoot = walking && /^(hip|knee|ankle|profile|toe)/.test(key);
      if (fixedFoot) this.speeds[key] = 0;
      a[key] = fixedFoot
        ? target.angles[key] || 0
        : follow(
            key,
            a[key] || 0,
            target.angles[key] || 0,
            /^(hair|bag)/.test(key) ? 16 : key === "head" ? 23 : 32,
          );
    }
    for (const key of ["dx", "dy", "blink", "gaze", "squash", "fingers", "pulse"] as const) {
      this.value[key] =
        (walking && (key === "dx" || key === "dy")) || key === "pulse" || key === "blink"
          ? target[key]
          : follow(key, this.value[key], target[key], key === "squash" ? 75 : 38);
    }
    return this.value;
  }
}
export function jointPoint(
  character: Character,
  name: string,
  f: Frame,
): { x: number; y: number; angle: number } {
  const art = character === "peter" ? peter : spider;
  const [parent, x, y] = art.bones[name];
  if (!parent) return { x: x + f.dx, y: y + f.dy, angle: (f.angles[name] || 0) * rad };
  const p = jointPoint(character, parent, f),
    c = Math.cos(p.angle),
    s = Math.sin(p.angle);
  return {
    x: p.x + x * c - y * s,
    y: p.y + x * s + y * c,
    angle: p.angle + (f.angles[name] || 0) * rad,
  };
}
export function wristFraction(character: Character, f: Frame) {
  const art = character === "peter" ? peter : spider,
    [x, y, w, h] = art.view;
  const hand = jointPoint(character, "wristR", f);
  return {
    x: 0.5 + ((hand.x - x) / w - 0.5) * (1 + f.squash * 0.45),
    y: 1 + ((hand.y - y) / h - 1) * (1 - f.squash),
  };
}
