import type { GhostEvent, Bubble } from "../personality/core";
import { FaceModel } from "./model";
import { GhostPainter, basePose, type Outfit } from "./renderer";
import { faceConfig as F } from "./config";
import type { Expression } from "./expressions";

export type RenderInput = {
  dark: boolean;
  hat: Outfit["hat"];
  headphones: boolean;
  asleep: boolean;
  dragged: boolean;
  picker: boolean;
  hover: boolean;
  caseStudy: boolean;
  pose: { yaw: number; pitch: number; roll: number } | undefined;
  x: number;
  y: number;
  gazeX: number;
  gazeY: number;
  bubble: Bubble | null;
  expression?: Expression;
};
export class FaceController {
  readonly model = new FaceModel();
  private painter: GhostPainter | null = null;
  private origin: number;
  private previousX = 0;
  private started = false;
  private size = 0;
  private ratio = 1;
  private bubble: Bubble | null = null;
  private bubbleStart = -1;
  private target: { x: number; y: number; until: number; relative: boolean } | null = null;
  constructor(
    private canvas: HTMLCanvasElement,
    now: number,
  ) {
    this.origin = now;
    if (typeof Path2D !== "undefined") {
      const ctx = canvas.getContext("2d");
      if (ctx) this.painter = new GhostPainter(ctx);
    }
  }
  resize(size: number, dpr: number) {
    this.size = size;
    this.ratio = Math.min(2, dpr || 1);
    const pixels = Math.round(size * 1.5 * this.ratio);
    if (this.canvas.width !== pixels || this.canvas.height !== pixels) {
      this.canvas.width = pixels;
      this.canvas.height = pixels;
    }
    this.canvas.style.width = size * 1.5 + "px";
    this.canvas.style.height = size * 1.5 + "px";
    this.canvas.style.marginLeft = this.canvas.style.marginRight = -size * 0.25 + "px";
    this.canvas.style.marginTop = -size * 0.35 + "px";
    this.canvas.style.marginBottom = -size * 0.15 + "px";
  }
  event(event: GhostEvent) {
    this.model.event({ ...event, at: event.at - this.origin });
    if (event.type === "accessoryChange")
      this.target = { x: 0, y: -0.8, until: event.at + F.reactionHold, relative: true };
    if (event.type === "sectionTip" && event.x !== undefined && event.y !== undefined)
      this.target = { x: event.x, y: event.y, until: event.at + F.reactionHold, relative: false };
  }
  draw(now: number, dt: number, input: RenderInput) {
    if (!this.painter || !this.size) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const velocity = this.started && dt > 0 ? (input.x - this.previousX) / dt : 0;
    this.previousX = input.x;
    this.started = true;
    if ((input.bubble?.start ?? -1) !== this.bubbleStart) {
      this.bubbleStart = input.bubble?.start ?? -1;
      if (input.bubble)
        this.bubble = {
          ...input.bubble,
          start: input.bubble.start - this.origin,
          until: input.bubble.until - this.origin,
        };
    }
    if (
      !input.bubble &&
      this.bubble &&
      now - this.origin > this.bubble.until + F.mouthHold + F.mouthFade
    )
      this.bubble = null;
    let gazeX = input.gazeX,
      gazeY = input.gazeY;
    if (this.target && now < this.target.until) {
      gazeX = this.target.relative
        ? this.target.x
        : (this.target.x - input.x - this.size / 2) / 140;
      gazeY = this.target.relative
        ? this.target.y
        : (this.target.y - input.y - this.size / 2) / 140;
    } else if (input.bubble && !input.picker) {
      gazeX *= 0.3;
      gazeY = -0.4;
    }
    const frame = this.model.step(now - this.origin, dt, {
      gazeX,
      gazeY,
      velocity,
      dragged: input.dragged,
      asleep: input.asleep,
      reduced,
      bubble: this.bubble,
      expression: input.expression,
    });
    // Picker and case-study orientation retain their existing rules.
    let yaw = input.caseStudy
      ? -0.45
      : input.picker
        ? input.pose?.yaw || 0
        : input.hover
          ? 0
          : (input.pose?.yaw || 0) * 0.2;
    let pitch = input.caseStudy ? 0.08 : input.picker ? 0.45 : 0;
    if (this.model.gesture === "turnAway")
      yaw -=
        0.35 *
        Math.sin(Math.min(1, (now - this.origin - this.model.start) / F.gestureTime) * Math.PI);
    const pose = basePose(frame, yaw, pitch);
    pose.roll += input.pose?.roll || 0;
    this.painter.paint(this.size, this.ratio, pose, frame, input.dark, {
      hat: input.hat,
      headphones: input.headphones,
    });
  }
  pauseFor(milliseconds: number) {
    this.origin += milliseconds;
    this.bubble = null;
    this.bubbleStart = -1;
  }
  destroy() {
    this.painter = null;
    const ctx = this.canvas.getContext("2d");
    ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
