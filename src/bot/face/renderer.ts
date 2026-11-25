import {
  drawBotAvatarFrame,
  restPose,
  botAvatarShapes,
  type BotAvatarDrawConfig,
  type BotAvatarPose,
  type BotAvatarHat,
} from "bot-avatars";
import { faceConfig as F } from "./config";
import type { FaceFrame } from "./model";
import { blendedEye, blendedMouth, trace } from "./geometry";

export const approvedBody = {
  path: botAvatarShapes.ghost,
  // Derived with the existing component's brightness=1.2 / saturation=1.59.
  lightColor: "rgb(23 13 13)",
  darkColor: "hsl(0.0 25.0% 100.0%)",
  shadow: 1.15,
  highlight: 1.45,
  light: 295,
  rim: 0.6,
  spread: 1.6,
  depth: 0.65,
};
export type Outfit = { hat: BotAvatarHat; headphones: boolean };
export function bodyConfig(dark: boolean, outfit: Outfit): BotAvatarDrawConfig {
  return {
    path: new Path2D(approvedBody.path),
    face: "eyes",
    faceX: F.faceX,
    faceY: F.faceY,
    faceScale: F.faceScale,
    color: dark ? approvedBody.darkColor : approvedBody.lightColor,
    ink: dark ? "#111111" : "#ffffff",
    shading: "smooth",
    shadow: approvedBody.shadow,
    highlight: approvedBody.highlight,
    light: approvedBody.light,
    rim: approvedBody.rim,
    spread: approvedBody.spread,
    depth: approvedBody.depth,
    // The ghost floats; keep the library's optional whirl trail out of both
    // the lab and portfolio render so nothing reads as a stray object behind it.
    whirl: { strength: 0, size: 1, width: 1, length: 1, tilt: 1 },
    roundness: 1,
    wear: {
      hat: outfit.hat,
      headphones: outfit.headphones,
      glasses: "none",
      bowTie: false,
      color: "#9099b5",
    },
    dpr: 1,
    typeKey: "ghost",
  };
}
// The library calls stroke twice for its eyes, inside its own projected face clip.
// Substituting only those two operations keeps the original body, light, projection
// and front accessories. The face is a separate draw pass, with no erased pixels.
export class GhostPainter {
  private ctx: CanvasRenderingContext2D;
  private bridge: CanvasRenderingContext2D;
  private frame: FaceFrame | null = null;
  private calls = 0;
  private wearCountdown = 0;
  private cfg: BotAvatarDrawConfig;
  private box = 80;
  private dpr = 1;
  private currentPose = restPose("default");
  private silhouette: Path2D;
  private activePath: Path2D;
  private pathReads = 0;
  private withWear = false;
  private rawStroke: CanvasRenderingContext2D["stroke"];
  private bound = new Map<PropertyKey, unknown>();
  constructor(
    ctx: CanvasRenderingContext2D,
    dark = false,
    outfit: Outfit = { hat: "none", headphones: false },
  ) {
    this.ctx = ctx;
    this.cfg = bodyConfig(dark, outfit);
    this.silhouette = this.cfg.path;
    this.activePath = this.silhouette;
    // In bot-avatars 0.2.2 the first path read is the rear-accessory pass,
    // and reads after both eyes are the front-accessory pass. Keep their
    // attachment bounds on the immutable head silhouette. Otherwise a
    // changing hem causes the library to rasterize accessory bounds anew.
    Object.defineProperty(this.cfg, "path", {
      get: () => {
        this.pathReads++;
        return this.withWear && (this.pathReads === 1 || this.calls === 2)
          ? this.silhouette
          : this.activePath;
      },
    });
    this.rawStroke = ctx.stroke.bind(ctx);
    this.bridge = new Proxy(ctx, {
      get: (target, key) => {
        if (key === "restore")
          return () => {
            target.restore();
            if (this.wearCountdown > 0 && --this.wearCountdown === 0 && this.frame) {
              // Front accessories are the library's next drawing pass.
              target.translate(0, -12);
              target.rotate((this.frame.accessoryTilt * Math.PI) / 180);
              target.translate(0, 12);
            }
          };
        if (key === "stroke")
          return (path?: Path2D) => {
            if (target.strokeStyle === F.overlayInk && this.calls < 2 && this.frame) {
              this.eye(this.calls, path);
              this.calls++;
              if (this.calls === 2) {
                this.mouthAndAccents();
                this.wearCountdown = 2;
              }
            } else if (path) this.rawStroke(path);
            else this.rawStroke();
          };
        if (this.bound.has(key)) return this.bound.get(key);
        const value = Reflect.get(target, key, target);
        if (typeof value === "function") {
          const fn = value.bind(target);
          this.bound.set(key, fn);
          return fn;
        }
        return value;
      },
      set: (target, key, value) => Reflect.set(target, key, value, target),
    });
  }
  paint(
    box: number,
    dpr: number,
    pose: BotAvatarPose,
    frame: FaceFrame,
    dark: boolean,
    outfit: Outfit,
    hem = true,
  ) {
    // The avatar library clears logical dimensions only. Clear the complete
    // backing store at identity so high-DPI frames cannot retain old silhouettes.
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
    this.ctx.restore();
    this.box = box;
    this.dpr = dpr;
    this.currentPose = pose;
    this.frame = frame;
    this.calls = 0;
    this.wearCountdown = 0;
    this.cfg.ink = F.overlayInk;
    this.cfg.color = dark ? approvedBody.darkColor : approvedBody.lightColor;
    this.cfg.dpr = dpr;
    this.cfg.wear!.hat = outfit.hat;
    this.cfg.wear!.headphones = outfit.headphones;
    if (hem && frame.hem.some((v) => Math.abs(v) > 0.001)) {
      const [a, b, c] = frame.hem;
      this.activePath = new Path2D(
        "M17 50C17 31.78 31.78 17 50 17C68.22 17 83 31.78 83 50V81.5Q72 " +
          (93.5 + a) +
          " 61 81.5Q50 " +
          (93.5 + b) +
          " 39 81.5Q28 " +
          (93.5 + c) +
          " 17 81.5Z",
      );
    } else this.activePath = this.silhouette;
    drawBotAvatarFrame(this.bridge, box, pose, this.cfg);
  }
  private ink() {
    return this.cfg.color === approvedBody.darkColor ? "#111111" : "#ffffff";
  }
  private eye(index: number, original?: Path2D) {
    const ctx = this.ctx,
      frame = this.frame!,
      params = index ? frame.pose.right : frame.pose.left,
      mix = frame.eyeMix[index];
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = this.ink();
    const blink = Math.max(0.1, 1 - frame.blink),
      near = 1 + (((index ? 1 : -1) * frame.gaze.x) / F.gazeClamp) * F.nearEye;
    ctx.translate(params.x, params.y - frame.talk.question * 0.6);
    ctx.rotate((params.tilt * Math.PI) / 180);
    const edge =
      1 - (1 - F.edgeScale) * Math.min(1, Math.abs(frame.gaze.x) / (F.gazeClamp * F.parallax));
    ctx.scale(params.width * near * edge, params.height * blink);
    ctx.beginPath();
    const topCover = params.lidTop * (1 - frame.blink),
      bottomCover = params.lidBottom * (1 - frame.blink);
    const top = -F.eyeRadiusY + topCover * F.eyeRadiusY * 2,
      bottom = F.eyeRadiusY - bottomCover * F.eyeRadiusY * 2,
      angle = params.lidAngle * (1 - frame.blink);
    ctx.moveTo(-20, top - angle * 20);
    ctx.lineTo(20, top + angle * 20);
    ctx.lineTo(20, bottom);
    ctx.lineTo(-20, bottom);
    ctx.closePath();
    if (topCover || bottomCover) ctx.clip();
    if (mix.oval > 1 - 0.00001 && Math.abs(params.roundness - 1) < 0.00001 && original) {
      // This is the exact pre-existing neutral eye path and line width.
      this.rawStroke(original);
    } else {
      ctx.beginPath();
      trace(ctx, blendedEye(mix, params.roundness));
      const ring = mix.ring || 0;
      for (let i = 0; i < F.points; i++) {
        const angle = (-i / F.points) * Math.PI * 2,
          x = Math.cos(angle) * F.eyeRadiusX * 0.55 * ring,
          y = Math.sin(angle) * F.eyeRadiusY * 0.55 * ring;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill("evenodd");
    }
    ctx.restore();
  }
  private faceBase() {
    const ctx = this.ctx,
      p = this.currentPose,
      e = this.box / 100,
      dpr = this.dpr,
      cos = Math.cos(p.roll),
      sin = Math.sin(p.roll),
      sx = p.sx * e,
      sy = p.sy * e,
      ty = 50 * (1 - p.sy) * e;
    ctx.setTransform(
      dpr * cos * sx,
      dpr * sin * sx,
      -dpr * sin * sy,
      dpr * cos * sy,
      dpr * (this.box * 0.75 + p.x * e - sin * ty),
      dpr * (this.box * 0.85 + p.y * e + cos * ty),
    );
    ctx.translate(F.faceX - 50, F.faceY - 50);
    ctx.scale(F.faceScale, F.faceScale);
  }
  private project(x: number, y: number) {
    const p = this.currentPose,
      a = Math.asin(Math.max(-1, Math.min(1, x / 30))) + p.yaw,
      b = Math.asin(Math.max(-1, Math.min(1, -y / 30))) + p.pitch;
    return {
      x: 30 * Math.sin(a) * Math.cos(b),
      y: -30 * Math.sin(b),
      sx: Math.cos(a),
      sy: Math.cos(b),
    };
  }
  private mouthAndAccents() {
    const ctx = this.ctx,
      f = this.frame!,
      m = f.pose.mouth;
    ctx.save();
    this.faceBase();
    ctx.fillStyle = this.ink();
    if (f.pose.blush > 0) {
      ctx.globalAlpha = f.pose.blush * 0.22;
      for (const side of [-1, 1]) {
        const p = this.project(side * 16 + f.gaze.x, 10 + f.gaze.y);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 4, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const visibility = Math.max(m.visibility, f.talk.visibility);
    if (visibility > 0.001) {
      const pos = this.project(m.x + f.gaze.x * 0.35, m.y + f.gaze.y * 0.35),
        talk = f.talk.visibility;
      ctx.save();
      ctx.globalAlpha = visibility;
      ctx.translate(pos.x, pos.y);
      ctx.scale(Math.max(0.1, pos.sx), Math.max(0.1, pos.sy) * visibility);
      const width = m.width * (1 - talk) + f.talk.width * talk,
        height = m.height * (1 - talk) + f.talk.height * talk;
      const mix = { ...f.mouthMix };
      for (const key of Object.keys(mix) as (keyof typeof mix)[]) mix[key] *= 1 - talk;
      mix.oval += talk;
      ctx.beginPath();
      trace(ctx, blendedMouth(mix, width, height, m.curve, m.skew));
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (f.pose.sweat > 0.01) {
      const p = this.project(24, -9);
      ctx.save();
      ctx.globalAlpha = f.pose.sweat * 0.55;
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.bezierCurveTo(-4, 2, -2, 5, 0, 5);
      ctx.bezierCurveTo(3, 5, 4, 2, 0, -4);
      ctx.fill();
      ctx.restore();
    }
    if (f.pose.tear > 0.01) {
      const p = this.project(-14 + f.gaze.x, 10);
      ctx.globalAlpha = f.pose.tear * 0.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 1.3, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.pose.sparkle > 0.01) {
      ctx.globalAlpha = f.pose.sparkle * 0.8;
      for (const side of [-1, 1]) {
        const p = this.project(side * 21, -9);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 3);
        ctx.lineTo(p.x + 1, p.y - 1);
        ctx.lineTo(p.x + 3, p.y);
        ctx.lineTo(p.x + 1, p.y + 1);
        ctx.lineTo(p.x, p.y + 3);
        ctx.lineTo(p.x - 1, p.y + 1);
        ctx.lineTo(p.x - 3, p.y);
        ctx.lineTo(p.x - 1, p.y - 1);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (f.pose.z > 0.01) {
      ctx.globalAlpha = f.pose.z * 0.55;
      ctx.font = "5px sans-serif";
      const p = this.project(22, -13);
      ctx.fillText("z", p.x, p.y);
    }
    ctx.restore();
  }
}
export function basePose(frame: FaceFrame, yaw = 0, pitch = 0) {
  const pose = restPose("default");
  pose.yaw = yaw;
  pose.pitch = pitch;
  pose.roll = (frame.body.roll * Math.PI) / 180;
  pose.x = frame.body.x;
  pose.y = frame.body.y - 12.5 * (1 - frame.body.sy);
  pose.sx = frame.body.sx;
  pose.sy = frame.body.sy;
  pose.lookX = frame.gaze.x;
  pose.lookY = frame.gaze.y;
  pose.blinkL = pose.blinkR = 0;
  return pose;
}
