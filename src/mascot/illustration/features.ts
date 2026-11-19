export const hands = {
  pocket: [0, 0, 0, 0, 0],
  relaxed: [0.4, 0.62, 0.68, 0.54, 0.43],
  open: [1, 1, 1, 1, 1],
  fist: [0.24, 0.16, 0.13, 0.13, 0.15],
  point: [0.55, 1, 0.17, 0.17, 0.18],
  grip: [0.48, 0.5, 0.45, 0.45, 0.45],
  web: [1, 1, 0.14, 0.12, 1],
  push: [0.75, 0.85, 0.9, 0.83, 0.75],
};
export const faces = {
  neutral: [0, 0, 0, 0],
  smile: [3, 0, 0, 0],
  grin: [10, 13, 3, 0],
  curious: [-4, 0, 8, 4],
  surprised: [-9, 22, 12, 0],
  worried: [-13, 4, 5, -6],
  relieved: [7, 4, -3, 0],
  sleepy: [1, 0, -7, 0],
  smirk: [5, 0, 2, 8],
  embarrassed: [-2, 3, 4, -5],
};
export type Face = keyof typeof faces;
export type Hand = keyof typeof hands;
export const expressionFor = (s: string): Face =>
  s in faces
    ? (s as Face)
    : (
        {
          greet: "grin",
          enter: "smile",
          drag: "worried",
          drop: "surprised",
          landing: "relieved",
          tuck: "embarrassed",
          sit: "sleepy",
          exit: "smirk",
          wall: "curious",
          hi: "grin",
        } as Record<string, Face>
      )[s] || "neutral";
export function handFor(s: string, side: string, character: string): Hand {
  if (s in hands) return s as Hand;
  if (s === "tuck") return side === "R" ? "push" : "relaxed";
  if (["drag", "drop", "exit"].includes(s)) return side === "R" ? "web" : "relaxed";
  if (["hang", "descend", "wall", "wave"].includes(s))
    return side === "R" || s === "wall" ? "grip" : "open";
  if (["hi", "greet"].includes(s)) return side === "R" ? "open" : "relaxed";
  if (s === "curious") return "point";
  if (character === "spider") return "fist";
  return ["hero", "idle", "sit"].includes(s) ? "pocket" : "relaxed";
}
export const handMarkup = (color: string) =>
  '<g data-hand="" stroke="var(--ink)" stroke-width="5" fill="' +
  color +
  '"><path d="M-16 -7Q-21 3 -19 19Q-17 34 -1 36Q15 36 20 19L17 0Q8 -11 -16 -7Z"/>' +
  Array.from({ length: 5 }, (_, i) => '<path data-digit="' + i + '"/>').join("") +
  '<path d="M-12 8Q-7 17 3 15" fill="none" stroke-width="3"/></g>';
export function digit(i: number, v: number) {
  const x = [-15, -13, -4, 5, 14][i],
    y = i === 0 ? 9 : 23;
  const dx = [-23, -10, -3, 5, 13][i] * v,
    dy = [13, 31, 35, 30, 23][i] * v + 3;
  return (
    "M" +
    (x - 4) +
    " " +
    y +
    "Q" +
    (x - 5 + dx * 0.4) +
    " " +
    (y + dy * 0.6) +
    " " +
    (x - 4 + dx) +
    " " +
    (y + dy) +
    "Q" +
    (x + dx) +
    " " +
    (y + dy + 7) +
    " " +
    (x + 5 + dx) +
    " " +
    (y + dy) +
    "Q" +
    (x + 6 + dx * 0.5) +
    " " +
    (y + dy * 0.5) +
    " " +
    (x + 5) +
    " " +
    y
  );
}
