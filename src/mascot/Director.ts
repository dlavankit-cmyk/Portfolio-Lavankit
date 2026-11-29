import { HomeMascot } from "./HomeMascot";
import { clamp, smooth, type MascotState } from "./poses";
import type { Character } from "./illustration/model";

export const CASE_STUDY_ROUTE = "#/work/";
export const CASE_STUDY_WALL = { side: "right", visibleFraction: 0.5 } as const;
export type EventName = "loaderEnd" | "maskUp" | "maskOff" | "enterCaseStudy" | "leaveCaseStudy";
type Anchor = "top" | "left" | "right" | "sky" | "ground";
type Stage = "exit" | "away" | "swingIn" | "release" | "land" | "wall" | "home" | "held";
type Rect = { left: number; right: number; top: number; bottom: number };
export class Director {
  home = new HomeMascot();
  persona: Character = "peter";
  preferred: Character = "peter";
  caseStudy = false;
  stage: Stage = "home";
  width = 0;
  height = 0;
  inset = 16;
  x = 0;
  y = 0;
  age = 0;
  clock = 0;
  next: Character = "peter";
  sx = 0;
  sy = 0;
  ax = 0;
  ay = 0;
  ex = 0;
  ey = 0;
  lastAnchor: Anchor | null = null;
  anchor: Anchor = "top";
  outcome = "";
  nav: Rect[] = [];
  scrollTilt = 0;
  constructor() {
    try {
      if (sessionStorage.getItem("portfolio-persona") === "spider") this.preferred = "spider";
    } catch {}
  }
  resize(w: number, h: number, inset: number, nav: Rect[]) {
    this.width = w;
    this.height = h;
    this.inset = inset;
    this.nav = nav;
    this.home.resize(w, h, inset);
  }
  get busy() {
    return ["exit", "away", "swingIn", "release", "land", "held"].includes(this.stage);
  }
  private start(s: Stage) {
    this.stage = s;
    this.age = 0;
    this.sx = this.x;
    this.sy = this.y;
  }
  transition(event: EventName) {
    if ((event === "maskUp" || event === "maskOff") && (this.busy || this.caseStudy)) return;
    if (event === "maskUp" || event === "maskOff") {
      this.preferred = event === "maskUp" ? "spider" : "peter";
      try {
        sessionStorage.setItem("portfolio-persona", this.preferred);
      } catch {}
    }
    if (event === "enterCaseStudy") this.caseStudy = true;
    if (event === "leaveCaseStudy") this.caseStudy = false;
    this.next = this.caseStudy ? "spider" : this.preferred;
    if (event === "loaderEnd") this.enter();
    else this.start("exit");
  }
  private enter() {
    this.persona = this.next;
    this.home = new HomeMascot();
    this.home.resize(this.width, this.height, this.inset);
    this.home.activate();
    this.x = this.home.x;
    this.y = this.home.y;
    if (this.persona === "spider") {
      this.x = this.width * 0.77;
      this.y = -this.home.height;
      this.start("swingIn");
    } else this.start("home");
  }
  pick() {
    if (this.busy) return false;
    this.start("held");
    return true;
  }
  drag(x: number, y: number) {
    if (this.stage === "held") {
      this.x = clamp(x, 0, this.width - this.home.width);
      this.y = clamp(y, 0, this.home.floor);
    }
  }
  release(vx = 0, vy = 0) {
    if (this.stage !== "held") return;
    const w = this.width,
      h = this.height,
      side = this.x > w * 0.5 ? -1 : 1;
    const pts: { kind: Anchor; x: number; y: number; weight: number; out: string }[] = [
      {
        kind: "top",
        x: w * (0.1 + 0.8 * Math.random()),
        y: 24,
        weight: 2 + clamp(-vy / 500),
        out: "pull",
      },
      {
        kind: "left",
        x: 24,
        y: h * (0.15 + 0.55 * Math.random()),
        weight: 1 + clamp(-vx / 500) + 1 - this.x / w,
        out: "wall",
      },
      {
        kind: "right",
        x: w - 24,
        y: h * (0.15 + 0.55 * Math.random()),
        weight: 1 + clamp(vx / 500) + this.x / w,
        out: "wall",
      },
      {
        kind: "sky",
        x: clamp(this.x + side * w * 0.27 + vx * 0.08, 24, w - 24),
        y: clamp(this.y - h * 0.25, 24, h * 0.65),
        weight: 2.5,
        out: "swing",
      },
      {
        kind: "ground",
        x: clamp(this.x + vx * 0.12, 24, w - 24),
        y: h - this.inset - 8,
        weight: 0.55 + clamp(vy / 900),
        out: "zip",
      },
    ];
    const safe = (p: (typeof pts)[number]) =>
      !this.nav.some(
        (r) =>
          p.x >= r.left - 24 && p.x <= r.right + 24 && p.y >= r.top - 24 && p.y <= r.bottom + 24,
      );
    const eligible = pts.filter((p) => p.kind !== this.lastAnchor && p.out !== this.outcome);
    const candidates = eligible.filter(safe);
    if (!candidates.length) {
      // A wide navigation bar can cover an entire edge. Search the other free
      // parts of the viewport before committing a thread to an anchor.
      for (const p of eligible) {
        for (const fraction of [0.2, 0.35, 0.5, 0.65, 0.8]) {
          const q = { ...p };
          if (p.kind === "left" || p.kind === "right") q.y = h * (0.15 + fraction * 0.55);
          else q.x = clamp(w * fraction, 24, w - 24);
          if (p.kind === "sky") q.y = clamp(h * fraction, 24, h - 24);
          if (safe(q)) {
            candidates.push(q);
            break;
          }
        }
      }
    }
    if (!candidates.length) {
      this.y = this.home.floor;
      this.start("land");
      return;
    }
    let n = Math.random() * candidates.reduce((sum, p) => sum + p.weight, 0);
    const p = candidates.find((p) => (n -= p.weight) <= 0) || candidates[0];
    this.anchor = this.lastAnchor = p.kind;
    this.outcome = p.out;
    this.ax = p.x;
    this.ay = p.y;
    this.ex = clamp(p.x - this.home.width / 2, 0, w - this.home.width);
    this.ey = clamp(p.y + 12, 20, this.home.floor);
    this.start("release");
  }
  step(dt: number, reduced = false) {
    this.age += dt;
    this.clock += dt;
    this.scrollTilt *= Math.exp(-dt * 6);
    let state: MascotState = "idle",
      web = 0,
      dust = 0,
      visible = true,
      message = "",
      phase = 0,
      direction = this.x > this.width / 2 ? -1 : 1,
      tilt = 0;
    let ax = this.ax,
      ay = this.ay;
    const t = this.age,
      wallX = this.width - this.home.width * CASE_STUDY_WALL.visibleFraction;
    const wallY =
      this.height * (0.46 + 0.15 * Math.sin(this.clock * 0.23)) - this.home.height * 0.4;
    switch (this.stage) {
      case "exit": {
        const u = reduced ? 1 : smooth(t / 0.56);
        state = this.persona === "peter" ? "walk" : "exit";
        phase = t * 2.2;
        if (this.persona === "peter") {
          message = "brb!";
          direction = this.sx < this.width * 0.5 ? -1 : 1;
          this.x =
            this.sx + ((direction < 0 ? -this.home.width - 20 : this.width + 20) - this.sx) * u;
        } else {
          web = 1 - u;
          ax = this.x + 20;
          ay = 0;
          this.y = this.sy - (this.height + this.home.height) * u;
        }
        if (u >= 1) this.start("away");
        break;
      }
      case "away":
        visible = false;
        if (t >= (reduced ? 0.02 : 0.7)) this.enter();
        break;
      case "swingIn": {
        const u = reduced ? 1 : smooth(t / 0.85);
        state = "swing";
        web = 1;
        ax = this.caseStudy ? this.width - 36 : this.home.homeX;
        ay = 0;
        this.x =
          this.sx +
          ((this.caseStudy ? wallX : this.home.homeX) - this.sx) * u -
          40 * Math.sin(Math.PI * u);
        this.y = this.sy + ((this.caseStudy ? wallY : this.home.floor) - this.sy) * u;
        if (u >= 1) this.start(this.caseStudy ? "wall" : "land");
        break;
      }
      case "wall":
        state = "wall";
        direction = -1;
        this.x = wallX;
        this.y = wallY;
        tilt = this.scrollTilt;
        break;
      case "held":
        state = "drag";
        break;
      case "release": {
        const hold = ["pull", "wall"].includes(this.outcome) ? 1.45 : 0;
        const u = reduced ? 1 : smooth((t - 0.18) / 0.58),
          fall = reduced ? 1 : smooth((t - 0.76 - hold) / 0.58);
        state =
          hold && u === 1 && fall === 0 ? (this.outcome === "pull" ? "hang" : "wall") : "drop";
        web = Math.min(1, t / 0.18) * (1 - fall);
        this.x = this.sx + (this.ex - this.sx) * u;
        const arch =
          this.outcome === "swing" ? Math.min(110, this.sy * 0.38) * Math.sin(Math.PI * u) : 0;
        this.y = this.sy + (this.ey - this.sy) * u - arch + (this.home.floor - this.ey) * fall;
        tilt = this.outcome === "swing" ? -16 * Math.sin(Math.PI * u) : 0;
        if (fall >= 1) this.start("land");
        break;
      }
      case "land": {
        state = "landing";
        dust = clamp(1 - t / 0.3);
        if (t > 0.42 || reduced) {
          if (this.caseStudy) this.start("swingIn");
          else {
            this.home.returnFrom(this.x, this.home.floor);
            this.start("home");
          }
        }
        break;
      }
      case "home": {
        const f = this.home.step(dt, reduced);
        ({ state, visible, phase, direction } = f);
        this.x = f.x;
        this.y = f.y;
        if (this.persona === "spider" && ["greet", "tuck", "sit", "stand"].includes(state))
          state = "hero";
        if (state === "greet") message = "Hey! Welcome to my portfolio.";
        return { ...f, state, visible, message, ax, ay, tilt, dust, web };
      }
    }
    return {
      x: this.x,
      y: this.y,
      state,
      visible,
      phase,
      direction,
      age: t,
      message,
      ax,
      ay,
      tilt,
      dust,
      web,
    };
  }
}
