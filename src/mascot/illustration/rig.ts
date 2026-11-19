import { contour, flexFoot, flexPath } from "./flex";
import { faces, hands, handFor, handMarkup, digit, expressionFor } from "./features";
import type { Frame } from "../poses";
import { peter } from "./peter";
import { badge } from "./badge";
import { spider } from "./spider";
import type { Angles, Character, Paint } from "./model";

export const drawings = { peter, spider };
const ns = "http://www.w3.org/2000/svg";
const paint = (color: Paint) =>
  color === "white" ? "#fff" : color === "black" ? "#111111" : "var(--" + color + ")";
const fixed = (value: number) => +value.toFixed(2);
let serial = 0;

export function makeIllustration(character: Character, guides = true) {
  const drawing = drawings[character];
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", drawing.view.join(" "));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "ink-character ink-" + character);
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  const id = "drawing-" + ++serial;
  const index = new Map<string, SVGGElement[]>();
  const defs: string[] = character === "spider" ? [badge(id + "-badge")] : [];
  const path = (d: string, attrs: string) => '<path d="' + d + '" ' + attrs + "/>";
  // Only bones with a painted descendant are instantiated in each ink/fill pass.
  function tree(parts: Record<string, string>, parent: string | null = null): string {
    return Object.entries(drawing.bones)
      .filter(([, bone]) => bone[0] === parent)
      .map(([key, [, x, y]]) => {
        const content = (parts[key] || "") + tree(parts, key);
        return (
          content &&
          '<g data-bone="' +
            key +
            '" transform="translate(' +
            x +
            " " +
            y +
            ')">' +
            content +
            "</g>"
        );
      })
      .join("");
  }
  const border = drawing.view[3] * (character === "peter" ? 0.016 : 0.0125);
  defs.push(
    `<filter id="${id}-rim" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${border * 0.58}" result="soft"/><feComponentTransfer in="soft" result="rim"><feFuncA type="linear" slope="85" intercept="-3.5"/></feComponentTransfer><feFlood flood-color="var(--keyline)" result="color"/><feComposite in="color" in2="rim" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
  );
  svg.style.setProperty("--active-rim", "url(#" + id + "-rim)");
  const flexes: { id: string; bone: string; d: string }[] = [];
  let partIndex = 0;
  const layers = drawing.layers
    .map((layer) => {
      const ink: Record<string, string> = {},
        fills: Record<string, string> = {};
      for (const part of layer) {
        const partId = id + "-p" + partIndex++;
        defs.push(path(part.shape, 'id="' + partId + '"'));
        const flexible =
          part.bone.startsWith("ankle") || part.bone === "hair" || part.bone === "eyes";
        if (flexible) flexes.push({ id: partId, bone: part.bone, d: part.shape });
        const use = '<use href="#' + partId + '" ';
        ink[part.bone] =
          (ink[part.bone] || "") +
          use +
          'fill="var(--ink)" stroke="var(--ink)" stroke-width="' +
          drawing.line +
          '"/>';
        if (character === "spider" && part.marks?.length) {
          defs.push('<clipPath id="' + partId + '-clip"><use href="#' + partId + '"/></clipPath>');
        }
        const marks = (part.marks || [])
          .map(([kind, color, width, d], i) => {
            const mid = partId + "-m" + i;
            if (flexible) flexes.push({ id: mid, bone: part.bone, d });
            return path(
              d,
              'id="' +
                mid +
                '" ' +
                (kind === "line"
                  ? 'fill="none" stroke="' + paint(color) + '" stroke-width="' + width + '"'
                  : 'fill="' + paint(color) + '"'),
            );
          })
          .join("");
        fills[part.bone] =
          (fills[part.bone] || "") +
          use +
          'fill="' +
          paint(part.fill) +
          '"/>' +
          (character === "spider" && marks
            ? '<g clip-path="url(#' + partId + '-clip)">' + marks + "</g>"
            : marks);
        if (character === "spider" && part.bone === "torso" && part.marks?.length) {
          fills.torso +=
            '<use href="#' +
            id +
            '-badge" transform="translate(-56 -165) rotate(3) scale(.83 .85)"/>';
        }
      }
      for (const side of ["L", "R"])
        if (fills["wrist" + side])
          fills["wrist" + side] +=
            '<g data-side="' +
            side +
            '" transform="translate(-6 12)">' +
            handMarkup(character === "peter" ? "var(--paper)" : "var(--red)") +
            "</g>";
      if (character === "peter" && fills.bag)
        fills.bag +=
          '<g transform="translate(84 81)"><g data-suit=""><path d="M-24 31L-36 -31Q-12 -42 8 -19L20 35Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="6"/><path d="M-31 -28L5 28M-15 -33L9 18M-26 -11Q-12 -18 1 -9M-21 3Q-6 -3 9 5" fill="none" stroke="var(--ink)" stroke-width="3"/></g><path d="M-34 26Q-1 16 29 31L25 49Q-2 35 -32 47Z" fill="var(--solid)" stroke="var(--paper)" stroke-width="5"/></g>';
      if (character === "peter" && fills.head)
        fills.head +=
          '<path data-mouth="" d="M-22 -32Q7 -29 34 -47" fill="var(--paper)" stroke="var(--ink)" stroke-width="5"/><path data-sweat="" opacity="0" d="M103 -112Q80 -83 99 -81Q115 -80 103 -112Z" stroke="var(--ink)" stroke-width="4" fill="var(--paper)"/>';
      if (character === "peter" && fills.head)
        fills.brows =
          '<path d="M-112 6Q-90 -8 -64 -2M10 -5Q31 -15 53 -7" fill="none" stroke="var(--ink)" stroke-width="7"/>';
      return tree(ink) + tree(fills);
    })
    .join("");
  const bones: Record<string, string> = {};
  if (guides)
    for (const [name, [parent, x, y]] of Object.entries(drawing.bones)) {
      if (parent)
        bones[parent] =
          (bones[parent] || "") + '<path class="guide-bone" d="M0 0L' + x + " " + y + '"/>';
      bones[name] = (bones[name] || "") + '<circle class="guide-joint" r="5"/>';
    }
  svg.innerHTML =
    "<defs>" +
    defs.join("") +
    "</defs>" +
    '<g data-body="">' +
    layers +
    '</g><g class="rig-guides" pointer-events="none">' +
    tree(bones) +
    "</g>";
  const bodyLayer = svg.querySelector<SVGGElement>("[data-body]")!;
  const painting = document.createElementNS(ns, "g");
  painting.id = id + "-painting";
  while (bodyLayer.firstChild) painting.append(bodyLayer.firstChild);
  // At the midpoint the near half is reflected into the far half, leaving
  // one opaque face with a matching silhouette on either side of the flip.
  const center = drawing.view[0] + drawing.view[2] / 2;
  const clip = document.createElementNS(ns, "clipPath");
  clip.id = id + "-near-half";
  const half = document.createElementNS(ns, "rect");
  half.setAttribute("x", String(center - drawing.view[2] * 2));
  half.setAttribute("y", String(drawing.view[1] - drawing.view[3]));
  half.setAttribute("width", String(drawing.view[2] * 2));
  half.setAttribute("height", String(drawing.view[3] * 3));
  clip.append(half);
  svg.querySelector("defs")!.append(clip);
  const turnView = document.createElementNS(ns, "g");
  turnView.setAttribute("pointer-events", "none");
  turnView.setAttribute("display", "none");
  for (const mirror of [false, true]) {
    const halfView = document.createElementNS(ns, "g");
    const view = document.createElementNS(ns, "use");
    view.setAttribute("href", "#" + painting.id);
    view.setAttribute("clip-path", "url(#" + clip.id + ")");
    if (mirror) halfView.setAttribute("transform", "translate(" + center * 2 + " 0) scale(-1 1)");
    halfView.append(view);
    turnView.append(halfView);
  }
  const direct = document.createElementNS(ns, "g");
  direct.append(painting);
  bodyLayer.append(direct, turnView);
  let lastTurn = 0;
  function front(amount: number) {
    if (amount === lastTurn) return;
    lastTurn = amount;
    const blend = Math.min(1, 2 * amount);
    direct.setAttribute("opacity", String(1 - blend));
    turnView.setAttribute("display", blend ? "inline" : "none");
    turnView.setAttribute("opacity", String(blend));
  }
  for (const node of svg.querySelectorAll<SVGGElement>("[data-bone]")) {
    const key = node.dataset.bone!;
    if (!index.has(key)) index.set(key, []);
    index.get(key)!.push(node);
  }
  const mouth = svg.querySelector("[data-mouth]");
  const previous = new Map<string, string>();
  const body = svg.querySelector("[data-body]")!;
  const fingers = svg.querySelector("[data-fingers]");
  const [vx, vy, vw, vh] = drawing.view;
  function pose(angles: Angles, dx = 0, dy = 0, frame?: Frame) {
    for (const [bone, nodes] of index) {
      const [, x, y] = drawing.bones[bone];
      const pelvis = bone === "pelvis";
      const gaze = frame?.gaze || 0;
      const eyeX =
        bone === "pupils"
          ? gaze * 0.45
          : bone === "eyes"
            ? gaze * (character === "spider" ? 1.15 : 0.8)
            : 0;
      const transform =
        "translate(" +
        fixed(x + eyeX + (pelvis ? dx : 0)) +
        " " +
        fixed(y + (pelvis ? dy : 0)) +
        ") rotate(" +
        fixed((angles[bone] || 0) * (bone === "brows" ? 0.45 : 1)) +
        ")" +
        (bone === "head" && frame
          ? " skewX(" +
            fixed((angles.head || 0) * 0.24) +
            ") scale(" +
            fixed(1 - Math.abs(angles.head || 0) * 0.007) +
            " 1)"
          : "") +
        (bone === "eyes" && frame
          ? " scale(" + fixed(1 - Math.abs(gaze) * 0.014) + " " + fixed(frame.blink) + ")"
          : "");
      if (previous.get(bone) === transform) continue;
      previous.set(bone, transform);
      for (const node of nodes) node.setAttribute("transform", transform);
    }
  }
  const deformations = flexes.map((f) => ({
    ...f,
    element: svg.querySelector("#" + f.id)!,
    points: contour(f.d),
    last: "",
  }));
  let lensRecovery = 1;
  const footView = { L: 0, R: 0 };
  const suit = svg.querySelector("[data-suit]"),
    sweat = svg.querySelector("[data-sweat]");
  const palms = [...svg.querySelectorAll<SVGGElement>("[data-hand]")].map((node) => ({
    node,
    side: node.parentElement!.getAttribute("data-side")!,
    digits: [...node.querySelectorAll("[data-digit]")],
    values: [0, 0, 0, 0, 0],
    exposure: 0,
  }));
  const faceValues = [0, 0, 0, 0];
  function render(frame: Frame, expression = "", age = 0, dt = 1) {
    const blend = 1 - Math.exp(-Math.max(0, dt) * 32),
      face = expressionFor(expression),
      target = faces[face];
    for (let i = 0; i < 4; i++) faceValues[i] += (target[i] - faceValues[i]) * blend;
    const [smile, open, brow, asym] = faceValues;
    for (const side of ["L", "R"] as const) footView[side] = frame.angles["profile" + side] || 0;
    for (const f of deformations) {
      const side = f.bone.endsWith("L") ? "L" : "R";
      const profile = footView[side],
        toe = frame.angles["toe" + side] || 0;
      let key = "",
        map: (x: number, y: number) => number[];
      if (f.bone === "hair") {
        const t = frame.angles.tuft || 0;
        key = "h" + t.toFixed(1);
        map = (x, y) => [
          x + Math.sin(x * 0.047 + t * 0.03) * t * Math.min(1, Math.abs(y) / 100),
          y + 0.35 * t * Math.cos(x * 0.022),
        ];
      } else if (f.bone === "eyes") {
        const mood = face === "grin" || face === "relieved" ? 1 : face === "worried" ? -0.45 : 0;
        const strength =
          character === "spider"
            ? expression === "drag" || expression === "drop"
              ? -0.9
              : mood
            : mood;
        key = "e" + strength;
        map = (x, y) => [x, y + (y > 0 ? -strength * Math.min(17, y * 0.25) : 0)];
      } else {
        key = "f" + profile.toFixed(2) + ":" + toe.toFixed(1);
        map = (x, y) => flexFoot(x, y, side, { profile, toe });
      }
      if (f.last !== key) {
        f.element.setAttribute("d", flexPath(f.points, map));
        f.last = key;
      }
    }
    mouth?.setAttribute(
      "d",
      `M-22 -32Q7 ${-29 + smile} 34 ${-47 + asym}Q7 ${-29 + smile + open} -22 -32Z`,
    );
    sweat?.setAttribute("opacity", face === "worried" || face === "embarrassed" ? ".9" : "0");
    const fold =
      expression === "enter" || expression === "greet"
        ? 1
        : expression === "tuck"
          ? Math.max(0, 1 - age / 1.28) + 0.095 * Math.sin(age * 12)
          : 0;
    suit?.setAttribute(
      "transform",
      `translate(0 ${30 * (1 - fold)}) scale(1 ${Math.max(0, fold)}) rotate(${fold * (frame.angles.bag || 0)})`,
    );
    for (const hand of palms) {
      const form = handFor(expression, hand.side, character),
        target = hands[form];
      hand.exposure +=
        ((form === "pocket" || (form === "fist" && character === "spider") ? 0 : 1) -
          hand.exposure) *
        blend;
      hand.node.setAttribute("transform", `scale(${fixed(hand.exposure)})`);
      hand.digits.forEach((node, i) => {
        hand.values[i] += (target[i] - hand.values[i]) * blend;
        node.setAttribute("d", digit(i, hand.values[i]));
      });
    }
    const airborne = ["drag", "drop", "swing", "wall", "hang"].includes(expression);
    const lensTarget = airborne ? 0.41 : expression === "hi" ? 1.07 : 1;
    lensRecovery += (lensTarget - lensRecovery) * (1 - Math.exp(-dt * (airborne ? 22 : 3.5)));
    const drawFrame = {
      ...frame,
      blink:
        frame.blink *
        (character === "spider"
          ? lensRecovery
          : face === "sleepy"
            ? 0.58
            : face === "surprised"
              ? 1.13
              : 1),
    };
    pose({ ...frame.angles, brows: brow }, frame.dx, frame.dy, drawFrame);
    const cx = vx + vw / 2,
      cy = vy + vh;
    const squash = frame.squash
      ? "translate(" +
        cx +
        " " +
        cy +
        ") scale(" +
        fixed(1 + frame.squash * 0.45) +
        " " +
        fixed(1 - frame.squash) +
        ") translate(" +
        -cx +
        " " +
        -cy +
        ")"
      : "";
    if (previous.get("body") !== squash) {
      body.setAttribute("transform", squash);
      previous.set("body", squash);
    }
    const extend = String(fixed(frame.fingers));
    if (fingers && previous.get("fingers") !== extend) {
      fingers.setAttribute("transform", "scale(" + extend + ")");
      previous.set("fingers", extend);
    }
  }
  return { svg, pose, render, front };
}
