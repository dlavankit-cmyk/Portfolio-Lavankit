import test from "node:test";
import assert from "node:assert/strict";
import { drawings } from "../illustration/rig";
import { limits } from "../poses";

type Point = [number, number];
// The authored contours use absolute moves, lines and quadratic Béziers.
function flatten(d: string) {
  const tokens = d.match(/[A-Z]|-?\d+(?:\.\d+)?/g)!;
  const points: Point[] = [];
  let at = 0,
    op = "",
    x = 0,
    y = 0;
  const number = () => Number(tokens[at++]);
  while (at < tokens.length) {
    if (/[A-Z]/.test(tokens[at])) op = tokens[at++];
    if (op === "Z") break;
    if (op === "Q") {
      const cx = number(),
        cy = number(),
        ex = number(),
        ey = number();
      for (let j = 1; j <= 20; j++) {
        const t = j / 20,
          u = 1 - t;
        points.push([
          u * u * x + 2 * u * t * cx + t * t * ex,
          u * u * y + 2 * u * t * cy + t * t * ey,
        ]);
      }
      x = ex;
      y = ey;
    } else {
      if (op === "V") y = number();
      else if (op === "M" || op === "L") {
        x = number();
        y = number();
        op = "L";
      } else throw Error("Unexpected silhouette command " + op);
      points.push([x, y]);
    }
  }
  return points;
}
function contains(points: Point[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
test("sweep each structural joint in 5° increments against the actual parent and child fills", () => {
  for (const [name, art] of Object.entries(drawings)) {
    const polygons = art.layers.flat().map((p) => ({ bone: p.bone, points: flatten(p.shape) }));
    for (const [bone, [parent, x, y]] of Object.entries(art.bones)) {
      if (!parent || !limits[bone] || ["hair", "bag", "pendant"].includes(bone)) continue;
      const children = polygons.filter((p) => p.bone === bone),
        parents = polygons.filter((p) => p.bone === parent);
      for (let angle = -limits[bone]; angle <= limits[bone]; angle += 5) {
        for (const r of [0, 4, 8])
          for (let a = 0; a < 360; a += 30) {
            const theta = (a * Math.PI) / 180,
              local = ((a - angle) * Math.PI) / 180;
            assert.ok(
              parents.some((p) =>
                contains(p.points, x + r * Math.cos(theta), y + r * Math.sin(theta)),
              ),
              name + " " + parent + " / " + bone,
            );
            assert.ok(
              children.some((p) => contains(p.points, r * Math.cos(local), r * Math.sin(local))),
              name + " " + bone + " at " + angle,
            );
          }
      }
    }
  }
});
