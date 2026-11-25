export const expressionNames = [
  "neutral",
  "happy",
  "laugh",
  "surprised",
  "worried",
  "scared",
  "dizzy",
  "ouch",
  "sleepy",
  "smug",
  "annoyed",
  "suspicious",
  "sad",
  "embarrassed",
  "proud",
  "excited",
  "panicking",
  "determined",
  "curious",
  "relieved",
] as const;
export type Expression = (typeof expressionNames)[number];
export type EyeShape = "oval" | "arch" | "chevron" | "dash" | "dot" | "spiral" | "ring";
export const eyeShapes: EyeShape[] = ["oval", "arch", "chevron", "dash", "dot", "spiral", "ring"];
export type MouthShape = "oval" | "halfMoon" | "wobble" | "dash" | "triangle";
export const mouthShapes: MouthShape[] = ["oval", "halfMoon", "wobble", "dash", "triangle"];
export type Eye = {
  width: number;
  height: number;
  tilt: number;
  roundness: number;
  x: number;
  y: number;
  lidTop: number;
  lidAngle: number;
  lidBottom: number;
  shape: EyeShape;
};
export type Mouth = {
  visibility: number;
  width: number;
  height: number;
  curve: number;
  skew: number;
  x: number;
  y: number;
  shape: MouthShape;
};
export type ExpressionPose = {
  left: Eye;
  right: Eye;
  mouth: Mouth;
  blush: number;
  sweat: number;
  tear: number;
  sparkle: number;
  z: number;
  gazeX: number;
  gazeY: number;
  tilt: number;
  puff: number;
  sag: number;
};
const eye: Eye = {
  width: 1,
  height: 1,
  tilt: 0,
  roundness: 1,
  x: 0,
  y: 0,
  lidTop: 0,
  lidAngle: 0,
  lidBottom: 0,
  shape: "oval",
};
const mouth: Mouth = {
  visibility: 0,
  width: 9,
  height: 3,
  curve: 0,
  skew: 0,
  x: 0,
  y: 17,
  shape: "oval",
};
function pose(
  left: Partial<Eye> = {},
  right: Partial<Eye> = left,
  m: Partial<Mouth> = {},
  extras: Partial<ExpressionPose> = {},
): ExpressionPose {
  return {
    left: { ...eye, ...left },
    right: { ...eye, ...right },
    mouth: { ...mouth, ...m },
    blush: 0,
    sweat: 0,
    tear: 0,
    sparkle: 0,
    z: 0,
    gazeX: 0,
    gazeY: 0,
    tilt: 0,
    puff: 0,
    sag: 0,
    ...extras,
  };
}
export const expressions: Record<Expression, ExpressionPose> = {
  neutral: pose(),
  happy: pose(
    { shape: "arch", height: 0.65, lidBottom: 0.12 },
    undefined,
    { visibility: 1, shape: "halfMoon", width: 10, height: 4 },
    { blush: 0.2 },
  ),
  laugh: pose(
    { shape: "arch", height: 0.42, y: -0.6 },
    undefined,
    { visibility: 1, shape: "halfMoon", width: 14, height: 8 },
    { blush: 0.3, puff: 0.02 },
  ),
  surprised: pose(
    { width: 1.18, height: 1.2 },
    undefined,
    { visibility: 1, width: 6, height: 8 },
    { puff: 0.06 },
  ),
  worried: pose(
    { height: 1.16, tilt: -12, lidAngle: -0.2 },
    { height: 1.16, tilt: 12, lidAngle: 0.2 },
    { visibility: 1, shape: "wobble", width: 10, height: 3, curve: -0.6 },
    { sweat: 1, sag: 0.03 },
  ),
  scared: pose(
    { shape: "dot", width: 0.76, height: 0.76, x: -0.4 },
    { shape: "dot", width: 0.76, height: 0.76, x: 0.4 },
    { visibility: 1, shape: "wobble", width: 8, height: 5 },
    { sweat: 0.5 },
  ),
  dizzy: pose(
    { shape: "spiral", height: 1.05 },
    { shape: "spiral", height: 0.9, tilt: 20 },
    { visibility: 1, shape: "wobble", width: 11, height: 3 },
    { tilt: 5 },
  ),
  ouch: pose(
    { shape: "chevron", tilt: 0, height: 0.8 },
    { shape: "chevron", tilt: 180, height: 0.8 },
    { visibility: 1, shape: "triangle", width: 11, height: 7 },
    { sag: 0 },
  ),
  sleepy: pose(
    { lidTop: 0.68, height: 0.8, lidAngle: 0.05 },
    undefined,
    { visibility: 0.65, width: 4, height: 5 },
    { z: 1, sag: 0.05 },
  ),
  smug: pose(
    { lidTop: 0.5, lidAngle: 0.15 },
    { lidTop: 0.15, lidAngle: -0.1 },
    { visibility: 0.7, shape: "dash", width: 9, height: 2, skew: -0.5 },
    { gazeX: 1.4, tilt: -3 },
  ),
  annoyed: pose(
    { lidTop: 0.6, lidAngle: 0.05 },
    { lidTop: 0.6, lidAngle: -0.05 },
    { visibility: 1, shape: "dash", width: 10, height: 1.8 },
    { gazeY: 0.2 },
  ),
  suspicious: pose(
    { lidTop: 0.5, lidAngle: -0.3 },
    { lidTop: 0.35, lidAngle: 0.3 },
    { visibility: 0.3, shape: "dash", width: 6, height: 1.5 },
    { gazeX: 2.5, tilt: 4 },
  ),
  sad: pose(
    { lidTop: 0.35, lidAngle: 0.35 },
    { lidTop: 0.35, lidAngle: -0.35 },
    { visibility: 1, shape: "wobble", width: 8, height: 2, curve: -1 },
    { tear: 0.35, sag: 0.06 },
  ),
  embarrassed: pose(
    { height: 0.85, lidTop: 0.15 },
    undefined,
    { visibility: 0.8, shape: "wobble", width: 7, height: 2 },
    { gazeX: -2.4, gazeY: 1.4, blush: 0.4, tilt: 3, sag: 0.02 },
  ),
  proud: pose(
    { shape: "arch", height: 0.9, y: -1 },
    undefined,
    { visibility: 0.65, shape: "halfMoon", width: 8, height: 3 },
    { puff: 0.06, gazeY: -0.5 },
  ),
  excited: pose(
    { shape: "ring", height: 1.2, width: 1.08 },
    undefined,
    { visibility: 1, shape: "halfMoon", width: 11, height: 6 },
    { sparkle: 1, puff: 0.04 },
  ),
  panicking: pose(
    { shape: "ring", width: 0.8, height: 1.1 },
    { shape: "ring", width: 0.8, height: 1.1 },
    { visibility: 1, width: 7, height: 9 },
    { sweat: 1, tilt: -3 },
  ),
  determined: pose(
    { lidTop: 0.3, lidAngle: -0.45 },
    { lidTop: 0.3, lidAngle: 0.45 },
    { visibility: 1, shape: "dash", width: 10, height: 2 },
    { tilt: -2, puff: 0.02 },
  ),
  curious: pose(
    { width: 1.1, height: 1.08 },
    { width: 0.85, height: 0.9, lidTop: 0.1 },
    { visibility: 0.1, width: 4, height: 3 },
    { tilt: 5, gazeY: -0.5 },
  ),
  relieved: pose(
    { shape: "arch", height: 0.6 },
    undefined,
    { visibility: 0.55, shape: "halfMoon", width: 8, height: 3 },
    { sag: 0.01 },
  ),
};
