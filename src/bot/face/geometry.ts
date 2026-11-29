import { faceConfig as F } from "./config";
import { eyeShapes, mouthShapes, type EyeShape, type MouthShape } from "./expressions";
export type Point = { x: number; y: number };
const n = F.points;
export function eyeContour(shape: EyeShape, index: number, roundness = 1): Point {
  const angle = (index / n) * Math.PI * 2,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  if (shape === "arch" || shape === "chevron" || shape === "spiral") {
    const first = index < n / 2,
      t = first ? index / (n / 2 - 1) : 1 - (index - n / 2) / (n / 2 - 1),
      v = t * 2 - 1,
      side = first ? -1 : 1;
    if (shape === "arch")
      return { x: v * F.eyeRadiusX, y: -(1 - v * v) * F.eyeRadiusY * 0.65 + side * 1.6 };
    if (shape === "chevron")
      return { x: (1 - Math.abs(v)) * F.eyeRadiusX + side * 1.5 - 2, y: v * F.eyeRadiusY };
    const a = t * Math.PI * 5.2,
      r = 1 + t * F.eyeRadiusX;
    return { x: Math.cos(a) * (r + side * 0.8), y: Math.sin(a) * (r + side * 0.8) };
  }
  const power = Math.max(0.5, roundness);
  return {
    x: Math.sign(cos) * Math.abs(cos) ** power * F.eyeRadiusX * (shape === "dot" ? 0.65 : 1),
    y:
      Math.sign(sin) *
      Math.abs(sin) ** power *
      F.eyeRadiusY *
      (shape === "dash" ? 0.18 : shape === "dot" ? 0.55 : 1),
  };
}
export function mouthContour(
  shape: MouthShape,
  index: number,
  width: number,
  height: number,
  curve: number,
  skew: number,
): Point {
  const a = (index / n) * Math.PI * 2,
    x = (Math.cos(a) * width) / 2;
  let y = (Math.sin(a) * height) / 2;
  if (shape === "halfMoon")
    y = Math.sin(a) > 0 ? Math.sin(a) * height : Math.sin(a) * height * 0.08;
  if (shape === "wobble")
    y +=
      Math.sin((x / (width || 1) + 0.5) * Math.PI * 3) * height * 0.4 -
      curve * (1 - (x / (width / 2 || 1)) ** 2) * 2;
  if (shape === "dash") y *= 0.35;
  if (shape === "triangle") {
    const t = (index / n) * 3,
      segment = Math.floor(t),
      u = t - segment,
      vertices = [
        { x: 0, y: -height * 0.6 },
        { x: width * 0.5, y: height * 0.5 },
        { x: -width * 0.5, y: height * 0.5 },
      ];
    const start = vertices[segment % 3],
      end = vertices[(segment + 1) % 3];
    return { x: start.x + (end.x - start.x) * u + skew * y, y: start.y + (end.y - start.y) * u };
  }
  return { x: x + skew * y, y };
}
export function blendedEye(mix: Record<EyeShape, number>, roundness = 1) {
  return Array.from({ length: n }, (_, i) => {
    let x = 0,
      y = 0;
    for (const shape of eyeShapes) {
      const p = eyeContour(shape, i, roundness),
        w = mix[shape] || 0;
      x += p.x * w;
      y += p.y * w;
    }
    return { x, y };
  });
}
export function blendedMouth(
  mix: Record<MouthShape, number>,
  width: number,
  height: number,
  curve: number,
  skew: number,
) {
  return Array.from({ length: n }, (_, i) => {
    let x = 0,
      y = 0;
    for (const shape of mouthShapes) {
      const p = mouthContour(shape, i, width, height, curve, skew),
        w = mix[shape] || 0;
      x += p.x * w;
      y += p.y * w;
    }
    return { x, y };
  });
}
export function trace(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}
