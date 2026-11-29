import { clamp, smooth, stride, type MascotState } from "./poses";

export class HomeMascot {
  state: MascotState = "enter";
  time = 0;
  age = 0;
  x = 0;
  y = 0;
  phase = 0;
  direction = -1;
  homeX = 0;
  floor = 0;
  height = 160;
  width = 68;
  private active = false;
  private idleSit = 12;
  private idleWalk = 23;
  private tripStart = 0;
  private tripEnd = 0;
  private tripDuration = 1;
  private dropFrom = 0;
  resize(w: number, h: number, bottom = 16) {
    const oldFloor = this.floor,
      oldHome = this.homeX;
    this.height = Math.min(w < 760 ? 164 : 220, h * 0.48);
    this.width = (this.height * 485) / 1140;
    this.homeX = Math.max(0, w - this.width - 14);
    this.floor = Math.max(0, h - this.height - bottom);
    if (!this.active) return;
    this.y = clamp(this.y + this.floor - oldFloor, 0, this.floor);
    this.x = clamp(this.x + this.homeX - oldHome, 0, this.homeX + this.width + 14);
    if (["enter", "walk", "return"].includes(this.state))
      this.walkTo(
        this.state,
        this.state === "walk" ? Math.max(0, this.homeX - this.width) : this.homeX,
      );
  }
  activate() {
    if (this.active) return;
    this.active = true;
    this.x = this.homeX + this.width + 14;
    this.y = this.floor;
    this.walkTo("enter", this.homeX);
    this.age = -0.5;
  }
  private set(state: MascotState) {
    this.state = state;
    this.age = 0;
  }
  private walkTo(state: MascotState, x: number) {
    this.set(state);
    this.tripStart = this.x;
    this.tripEnd = x;
    this.direction = Math.sign(x - this.x) || 1;
    this.tripDuration = Math.max(
      0.32,
      Math.abs(x - this.x) / (((stride * this.height) / 1140) * 0.9),
    );
  }
  returnFrom(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.walkTo("return", this.homeX);
  }
  pick(x: number, y: number) {
    this.set("drag");
    this.x = x;
    this.y = y;
  }
  drag(x: number, y: number, w: number, h: number) {
    this.x = clamp(x, 0, w - this.width);
    this.y = clamp(y, 0, Math.min(h - this.height, this.floor));
  }
  release() {
    this.dropFrom = this.y;
    this.set("drop");
  }
  step(dt: number, reduced = false) {
    this.time += dt;
    this.age += dt;
    let dust = 0,
      web = 0;
    const visible = this.active && this.age >= 0;
    if (visible) {
      if (reduced && this.state !== "drag") {
        this.set("idle");
        this.x = this.homeX;
        this.y = this.floor;
      } else if (["enter", "walk", "return"].includes(this.state)) {
        const u = clamp(this.age / this.tripDuration),
          old = this.x;
        // Short acceleration and braking ramps with a planted-foot cruise between them.
        const ramp = 0.18;
        const distance =
          u < ramp
            ? (u * u) / (2 * ramp)
            : u > 1 - ramp
              ? 1 - ramp - (1 - u) ** 2 / (2 * ramp)
              : u - ramp / 2;
        this.x = this.tripStart + ((this.tripEnd - this.tripStart) * distance) / (1 - ramp);
        this.phase += Math.abs(this.x - old) / ((stride * this.height) / 1140);
        this.y = this.floor;
        if (u >= 1) {
          if (this.state === "walk") this.walkTo("return", this.homeX);
          else {
            this.set(this.state === "enter" ? "greet" : "idle");
            this.idleSit = this.time + 12 + Math.random() * 3;
            this.idleWalk = this.time + 22 + Math.random() * 4;
          }
        }
      } else if (this.state === "greet" && this.age > 2.25) this.set("tuck");
      else if (this.state === "tuck" && this.age > 1.55) this.set("idle");
      else if (this.state === "curious" && this.age > 1.8) this.set("idle");
      else if (this.state === "idle") {
        if (this.time >= this.idleSit) {
          this.set("sit");
          this.idleSit = Infinity;
        } else if (this.time >= this.idleWalk)
          this.walkTo("walk", Math.max(0, this.homeX - ((stride * this.height) / 1140) * 1.15));
        else if (this.age > 5.4) this.set("curious");
      } else if (this.state === "sit" && this.age >= 4.2) this.set("stand");
      else if (this.state === "stand" && this.age >= 0.78) this.set("idle");
      else if (this.state === "drop") {
        const u = clamp(this.age / 0.48);
        this.y = this.dropFrom + (this.floor - this.dropFrom) * u * u;
        web = smooth(this.age / 0.095) * (1 - smooth((u - 0.73) / 0.27));
        if (u === 1) {
          this.set("landing");
          dust = 1;
        }
      } else if (this.state === "landing") {
        dust = clamp(1 - this.age / 0.26);
        if (this.age > 0.36) this.walkTo("return", this.homeX);
      }
    }
    return {
      state: this.state,
      x: this.x,
      y: this.y,
      phase: this.phase,
      age: Math.max(0, this.age),
      direction: this.direction,
      web,
      dust,
      visible,
    };
  }
}
