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
  let partIndex = 0;
  const layers = drawing.layers
    .map((layer) => {
      const ink: Record<string, string> = {},
        fills: Record<string, string> = {};
      for (const part of layer) {
        const partId = id + "-p" + partIndex++;
        defs.push(path(part.shape, 'id="' + partId + '"'));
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
          .map(([kind, color, width, d]) =>
            path(
              d,
              kind === "line"
                ? 'fill="none" stroke="' + paint(color) + '" stroke-width="' + width + '"'
                : 'fill="' + paint(color) + '"',
            ),
          )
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
      if (character === "peter" && fills.wristR) {
        fills.wristR +=
          '<g data-fingers="" transform="scale(0)" stroke="var(--ink)" stroke-width="9" fill="var(--paper)"><path d="M-19 8 Q-37 22 -45 40 Q-47 47 -41 48 Q-37 48 -22 29 L-31 50 Q-33 58 -26 58 Q-20 57 -3 31 L6 19Z"/></g>';
      }
      if (character === "peter" && fills.head)
        fills.head +=
          '<path data-mouth="" d="M-22 -32Q7 -29 34 -47" fill="none" stroke="var(--ink)" stroke-width="5"/>';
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
        fixed(angles[bone] || 0) +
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
  function render(frame: Frame, expression = "") {
    if (mouth && previous.get("expression") !== expression) {
      mouth.setAttribute(
        "d",
        expression === "greet"
          ? "M-22 -32Q7 -27 34 -47Q17 -9 -8 -23Z"
          : expression === "curious"
            ? "M-10 -30Q12 -45 31 -42"
            : "M-22 -32Q7 -29 34 -47",
      );
      previous.set("expression", expression);
    }
    pose(frame.angles, frame.dx, frame.dy, frame);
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
  return { svg, pose, render };
}
