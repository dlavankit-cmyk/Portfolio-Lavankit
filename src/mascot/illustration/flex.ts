// Decode absolute illustration paths once; variants retain identical command topology.
export function contour(d: string) {
  const t = d.match(/[A-Z]|-?\d+(?:\.\d+)?/g)!;
  let x = 0,
    y = 0,
    i = 0,
    op = "";
  const points: { op: string; x: number; y: number }[] = [];
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) op = t[i++];
    if (op === "Z") {
      points.push({ op, x, y });
      continue;
    }
    const count = op === "Q" ? 2 : op === "C" ? 3 : 1;
    for (let j = 0; j < count; j++) {
      if (op === "V") y = +t[i++];
      else if (op === "H") x = +t[i++];
      else {
        x = +t[i++];
        y = +t[i++];
      }
      points.push({ op: j ? "" : op === "V" || op === "H" ? "L" : op, x, y });
    }
    if (op === "M") op = "L";
  }
  return points;
}
export type FootPose = { profile: number; toe: number };
export function flexFoot(x: number, y: number, side: string, f: FootPose) {
  const sign = side === "L" ? -1 : 1,
    ball = sign * 50;
  const profileX = x + sign * 0.25 * y * f.profile;
  const weight = Math.max(0, Math.min(1, (sign * (x - ball) + 12) / 27));
  const a = (f.toe * weight * Math.PI) / 180,
    dx = profileX - ball,
    dy = y - 67;
  return [ball + dx * Math.cos(a) - dy * Math.sin(a), 67 + dx * Math.sin(a) + dy * Math.cos(a)];
}
export function flexPath(
  points: ReturnType<typeof contour>,
  map: (x: number, y: number) => number[],
) {
  return points
    .map((p) =>
      p.op === "Z"
        ? "Z"
        : p.op +
          map(p.x, p.y)
            .map((n) => +n.toFixed(2))
            .join(" ") +
          " ",
    )
    .join("");
}
// Vertical extremum of the same transformed quadratic contour used by the renderer.
export function soleDepth(
  points: ReturnType<typeof contour>,
  side: string,
  profile: number,
  toe: number,
  roll: number,
) {
  const a = (roll * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a);
  const height = (p: (typeof points)[number]) => {
    const [x, y] = flexFoot(p.x, p.y, side, { profile, toe });
    return x * s + y * c;
  };
  let prev = 0,
    max = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.op === "Z") continue;
    let end = height(p);
    if (p.op === "Q") {
      const mid = end;
      end = height(points[++i]);
      const t = (prev - mid) / (prev - 2 * mid + end);
      if (t > 0 && t < 1)
        max = Math.max(max, (1 - t) ** 2 * prev + 2 * t * (1 - t) * mid + t * t * end);
    }
    max = Math.max(max, end);
    prev = end;
  }
  return max;
}

// Advance a fixed piece of sole material from one roll angle to the next.
// The stance table cancels its horizontal motion at the floor.
export function contactShift(
  paths: ReturnType<typeof contour>[],
  side: string,
  toe: number,
  roll: number,
  nextToe: number,
  nextRoll: number,
) {
  let peak = -Infinity,
    shift = 0;
  for (const path of paths) {
    let a = [0, 0, 0],
      b = a;
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      if (p.op === "Z") continue;
      const coordinates = (p: (typeof path)[number]) => {
        const [x, y] = flexFoot(p.x, p.y, side, { profile: 1, toe }),
          [nx, ny] = flexFoot(p.x, p.y, side, { profile: 1, toe: nextToe });
        const r = (roll * Math.PI) / 180,
          n = (nextRoll * Math.PI) / 180;
        return [
          x * Math.cos(r) - y * Math.sin(r),
          x * Math.sin(r) + y * Math.cos(r),
          nx * Math.cos(n) - ny * Math.sin(n),
        ];
      };
      b = coordinates(p);
      if (p.op === "Q") {
        const mid = b;
        b = coordinates(path[++i]);
        const t = (a[1] - mid[1]) / (a[1] - 2 * mid[1] + b[1]);
        if (t > 0 && t < 1) {
          const u = 1 - t,
            at = (j: number) => u * u * a[j] + 2 * u * t * mid[j] + t * t * b[j];
          if (at(1) > peak) {
            peak = at(1);
            shift = at(0) - at(2);
          }
        }
      }
      if (b[1] > peak) {
        peak = b[1];
        shift = b[0] - b[2];
      }
      a = b;
    }
  }
  return shift;
}
