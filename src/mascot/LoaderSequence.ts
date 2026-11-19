import { clamp, smooth, type MascotState } from "./poses";

export function loaderSize(width: number, height: number) {
  const ring = Math.max(240, Math.min(width * 0.7, height * 0.42, 460));
  const gutter = Math.max(36, (width - ring) / 2 - 12);
  const h = Math.min(width < 650 ? 120 : 172, (gutter * 922) / 396, height * 0.28);
  return { height: h, width: (h * 396) / 922 };
}
export class LoaderSequence {
  time = 0;
  completeAt: number | null = null;
  private releaseAt: number | null = null;
  private finishTime = 0;
  step(dt: number, progress: number, complete: boolean, w: number, h: number, reduced = false) {
    this.time += dt;
    if (complete && this.completeAt === null) this.completeAt = this.time;
    const size = loaderSize(w, h),
      anchorX = Math.max(
        size.width * 0.58,
        Math.min(w * 0.17, (w - Math.max(240, Math.min(w * 0.7, h * 0.42, 460))) / 4),
      );
    const baseX = anchorX - size.width * 0.5,
      hangY = h * 0.35 - size.height * 0.55,
      floor = h - size.height - 16;
    // Cached visits still get a readable descent and a short suspended hold.
    const descentDuration =
      this.completeAt === null ? 0.84 : Math.min(0.84, this.completeAt + 0.34);
    const arrival = smooth(this.time / descentDuration);
    const ready = progress >= 0.85 || complete;
    if (this.releaseAt === null && ready && this.time >= descentDuration + 0.1)
      this.releaseAt = this.time;
    let state: MascotState = "descend",
      x = baseX,
      y = -size.height + (hangY + size.height) * arrival;
    const sway =
      Math.sin(this.time * 3.4) * Math.exp(-this.time * 0.4) + 0.15 * Math.sin(this.time * 1.34);
    let tilt = sway * 4,
      web = clamp(this.time / 0.22),
      message = "",
      dust = 0,
      done = false;
    if (this.releaseAt === null) {
      if (arrival >= 1) {
        state = this.time % 8 > 6 ? "clock" : this.time % 5 > 3.5 ? "wave" : "hang";
        x += sway * 3;
      }
    } else {
      this.finishTime += dt * (complete ? 1.45 : 1);
      const t = this.finishTime;
      if (t < 0.43) {
        const u = t / 0.43;
        state = "swing";
        y = hangY + (floor - hangY) * u * u;
        x += 12 * 4 * u * (1 - u);
        tilt = -9 * 4 * u * (1 - u);
        web = clamp(1 - u * 3);
      } else if (t < 0.6) {
        state = "landing";
        y = floor;
        tilt = 0;
        web = 0;
        dust = 1 - (t - 0.43) / 0.17;
      } else if (t < 1.22) {
        state = "hi";
        y = floor;
        tilt = 0;
        web = 0;
        message = "Hi! 👋";
      } else if (t < 2.05) {
        state = "change";
        y = floor;
        tilt = 0;
        web = 0;
        message = "Hold on, gotta change!";
      } else {
        const u = clamp((t - 2.05) / 0.43);
        state = "exit";
        y = floor - (h + size.height) * u * u;
        x += u * 18;
        tilt = -u * 9;
        web = clamp((t - 2.05) / 0.07) * (1 - u);
        done = u >= 1 && complete;
      }
    }
    if (reduced) {
      state = "hero";
      y = hangY;
      tilt = 0;
      web = 0;
      dust = 0;
      message = "";
      done = complete;
    }
    if (this.completeAt !== null && this.time - this.completeAt >= 2.12) done = true;
    return {
      state,
      x,
      y,
      web,
      tilt,
      message,
      dust,
      done,
      anchorX,
      visible: !(state === "exit" && this.finishTime >= 2.48),
    };
  }
}
