import { FaceController } from "../face/controller";
import { ghostConfig as C } from "./ghostConfig";
import { ghostLines as L } from "./ghostLines";
import {
  EventBus,
  SpeechEngine,
  PokeCounter,
  ShakeDetector,
  Games,
  advanceFlight,
  clamp,
  releaseVelocity,
  storageRead,
  storageWrite,
  type Flight,
  type Game,
  type EventName,
  type GhostEvent,
  type Sample,
  type Bubble,
  type Context,
  placeBubble,
} from "./core";
import type { AccessoryId } from "../accessories";
import { attachSiteInputs } from "./siteInputs";
import type { Expression } from "../face/expressions";
import {
  mascotGameSound,
  prepareMascotAudio,
  preloadMascotDragSound,
  playMascotSound,
  startMascotDragSound,
  stopMascotDragSound,
} from "./mascotSounds";

export type View = {
  dark: boolean;
  picker: boolean;
  hover: boolean;
  dragging: boolean;
  sleeping: boolean;
  happy: boolean;
  hat: Exclude<AccessoryId, "headphones">;
  headphones: boolean;
  pose: { yaw: number; pitch: number; roll: number } | undefined;
  effect: string;
  game: Game | null;
  bubble: Bubble | null;
  debug: boolean;
  force: boolean;
};
export class GhostRuntime {
  readonly bus = new EventBus();
  readonly speech = new SpeechEngine();
  readonly games = new Games();
  readonly pokes = new PokeCounter();
  view: View = {
    dark: false,
    picker: false,
    hover: false,
    dragging: false,
    sleeping: false,
    happy: false,
    hat: "none",
    headphones: false,
    pose: undefined,
    effect: "",
    game: null,
    bubble: null,
    debug: false,
    force: false,
  };
  x = 0;
  y = 0;
  size = C.physics.minSize;
  direction = 1;
  width = 0;
  height = 0;
  floor = 0;
  landingCenter = false;
  private landingWait = false;
  private landingMove: { fromX: number; fromY: number; startedAt: number; duration: number } | null = null;
  log: GhostEvent[] = [];
  throws = 0;
  lastActivity = 0;
  resting = true;
  caseStudy = false;
  private face: FaceController | null = null;
  private raf = 0;
  private timer = 0;
  private last = 0;
  private destroyed = false;
  private pausedAt = 0;
  private down: Sample | null = null;
  private samples: Sample[] = [];
  private shake = new ShakeDetector();
  private flight: Flight | null = null;
  private perch: { left: number; right: number; top: number } | null = null;
  private navs: { el: HTMLElement; left: number; right: number; top: number; bottom: number }[] =
    [];
  private safe = { top: 0, right: 0, bottom: 0, left: 0 };
  private wakeAt = 0;
  private dropRecoveryAt: number | null = null;
  private effectUntil = 0;
  private heldAt = 0;
  private heldOrigin: Sample | null = null;
  private heldFired = false;
  private longFired = false;
  private firstLong = false;
  private offerRequested = false;
  private hoverAt = 0;
  private hoverSpoken = -Infinity;
  private reactionUntil = 0;
  private aim = { x: 0, y: 0 };
  private pointer = { x: -1000, y: -1000, touch: false };
  private fledAt = -Infinity;
  private catchTarget: { x: number; y: number } | null = null;
  private gameOrigin: { x: number; y: number } | null = null;
  private hideTarget: { x: number; y: number } | null = null;
  private taskQueue: { at: number; fn: () => void }[] = [];
  private cleanup: (() => void)[] = [];
  private partyParticles: { x: number; y: number; vx: number; vy: number; color: string }[] = [];
  private impactAt = 0;
  private impactPower = 0;
  private impactOrigin = { x: 0, y: 0 };
  private noteAt = 0;
  private bubbleBox = { width: 80, height: 28 };
  private bubblePosition: { left: number; top: number } | null = null;
  private lastBubble: Bubble | null = null;
  private pendingMandatory: GhostEvent[] = [];
  private lastAmbientOffer = -Infinity;
  private born = performance.now();
  private effectContext: CanvasRenderingContext2D | null;
  constructor(
    readonly root: HTMLElement,
    readonly body: HTMLElement,
    readonly bubble: HTMLElement,
    readonly canvas: HTMLCanvasElement,
    private changed: (view: View) => void,
    liveCanvas?: HTMLCanvasElement,
  ) {
    preloadMascotDragSound();
    const now = performance.now();
    if (liveCanvas) this.face = new FaceController(liveCanvas, now);
    this.lastActivity = now;
    this.speech.scheduleAmbient(now);
    this.view.dark = document.documentElement.classList.contains("dark");
    this.view.debug = new URLSearchParams(location.search).get("ghostdebug") === "1";
    this.caseStudy = location.hash.startsWith("#/work/");
    this.effectContext = canvas.getContext("2d");
    this.resize();
    this.x = this.width - this.size - C.physics.cornerInset;
    this.y = this.floor;
    this.bus.on((event) => this.react(event));
    if (this.face) this.bus.on((event) => this.face?.event(event));
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries)
        if (entry.target === bubble && entry.contentRect.width > 0) {
          this.bubbleBox = {
            width: entry.contentRect.width + C.visuals.bubblePadding,
            height: bubble.offsetHeight,
          };
        }
      this.resume();
    });
    observer.observe(bubble);
    this.cleanup.push(() => observer.disconnect());
    const resize = () => this.resize();
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    this.cleanup.push(() => {
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
    });
    const visible = () => {
      const time = performance.now();
      if (document.hidden) {
        this.pausedAt = time;
        this.emit("tabHidden");
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        clearTimeout(this.timer);
      } else {
        const away = time - this.pausedAt;
        this.face?.pauseFor(away);
        this.games.started += away;
        this.games.nextHop += away;
        for (const task of this.taskQueue) task.at += away;
        if (this.wakeAt) this.wakeAt += away;
        if (this.dropRecoveryAt !== null) this.dropRecoveryAt += away;
        this.lastActivity += away;
        if (away >= C.site.away) this.emit("tabVisible");
        this.last = 0;
        this.resume();
      }
    };
    document.addEventListener("visibilitychange", visible);
    this.cleanup.push(() => document.removeEventListener("visibilitychange", visible));
    this.cleanup.push(attachSiteInputs(this));
    this.publish();
    this.resume();
  }
  now() {
    return performance.now();
  }
  context(): Context {
    return {
      dragged: this.view.dragging || !!this.down || !!this.flight || !this.resting,
      asleep: this.view.sleeping,
      picker: this.view.picker,
      game: !!this.games.active,
      visible: !document.hidden,
    };
  }
  emit(type: EventName, data: Partial<GhostEvent> = {}) {
    this.bus.emit({ type, at: this.now(), ...data });
  }
  schedule(delay: number, fn: () => void) {
    this.taskQueue.push({ at: this.now() + delay, fn });
    this.resume();
  }
  private publish() {
    if (this.destroyed) return;
    this.view = {
      ...this.view,
      bubble: this.speech.bubble,
      game: this.games.active,
      force: this.speech.force,
    };
    this.changed(this.view);
  }
  private react(event: GhostEvent) {
    this.log.push(event);
    if (this.log.length > C.speech.logLimit) this.log.shift();
    // Audio reacts only to deliberate mascot actions. Speech and ambient lines stay silent.
    if (event.type === "pickup") startMascotDragSound();
    if (event.type === "release" || event.type === "tabHidden") stopMascotDragSound();
    if (event.type === "accessoryChange") playMascotSound("accessory");
    if (event.type === "throw") playMascotSound("throw");
    if ((event.type === "edgeHit" || event.type === "cornerHit") && this.flight)
      playMascotSound("wall");
    if (event.type === "bounce" && this.flight) playMascotSound("bounce");
    if (event.type === "poke") playMascotSound("poke");
    if (event.type === "gameStart") {
      if (event.pool === "games.catchStart") mascotGameSound("catch");
      else if (event.pool === "games.hideStart") mascotGameSound("hide");
      else if (event.pool === "easter.partyStart") mascotGameSound("party");
    }
    if (event.type === "gameEnd") {
      if (event.pool === "games.catchWin") mascotGameSound("catch", true, true);
      else if (event.pool === "games.catchLose") mascotGameSound("catch", true);
      else if (event.pool === "games.hideFound") mascotGameSound("hide", true, true);
      else if (event.pool === "games.hideEnd") mascotGameSound("hide", true);
      else if (event.pool === "easter.partyStart") mascotGameSound("party", true);
    }
    if (
      event.type === "sectionTip" &&
      (this.view.sleeping || this.view.dragging || this.games.active || this.view.picker)
    )
      return;
    const did = this.landingWait ? false : this.speech.react(event, this.context());
    if (!this.landingWait && event.mandatory && !did) this.pendingMandatory.push(event);
    if (did && (event.type === "sectionTip" || event.type === "hoverTip")) this.effect("hop");
    const reactions: Partial<Record<EventName, string>> = {
      pickup: "sag",
      shake: "dizzy",
      heldLong: "sag",
      poke: "squish",
      edgeHit: "impact",
      cornerHit: "dizzy",
      wake: "hop",
      longPress: "suspicious",
      pointerHoverGhost: "lean",
      accessoryChange: "hop",
      easterEgg: "hop",
    };
    if (reactions[event.type] && this.dropRecoveryAt === null) this.effect(reactions[event.type]!);
    this.publish();
    this.resume();
  }
  effect(name: string) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) name = "fade";
    this.view.effect = name;
    this.effectUntil =
      this.now() +
      (name === "sulk"
        ? C.pointer.sulkTime
        : name === "glow"
          ? C.games.glowDuration
          : C.visuals.effectDuration);
    this.publish();
    this.resume();
  }
  resize() {
    this.width = innerWidth;
    const viewport = window.visualViewport;
    this.height = viewport && viewport.scale === 1 ? viewport.height + viewport.offsetTop : innerHeight;
    this.size = clamp(this.width * C.physics.sizeRatio, C.physics.minSize, C.physics.maxSize);
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);pointer-events:none";
    document.body.append(probe);
    const styles = getComputedStyle(probe);
    this.safe = {
      top: parseFloat(styles.paddingTop) || 0,
      right: parseFloat(styles.paddingRight) || 0,
      bottom: parseFloat(styles.paddingBottom) || 0,
      left: parseFloat(styles.paddingLeft) || 0,
    };
    probe.remove();
    this.floor =
      this.height -
      this.size -
      this.safe.bottom -
      (this.width < C.physics.mobileBreakpoint ? C.physics.mobileBottom : C.physics.desktopBottom);
    this.refreshNav();
    this.face?.resize(this.size, typeof devicePixelRatio === "number" ? devicePixelRatio : 1);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.resume();
  }
  refreshNav() {
    this.navs = Array.from(document.querySelectorAll<HTMLElement>("nav"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      })
      .filter((r) => r.bottom > 0 && r.top < this.height);
    if (this.perch) {
      const nav = this.navs.find((n) => n.left === this.perch!.left);
      if (nav)
        this.perch = {
          left: nav.left,
          right: nav.right - this.size,
          top: Math.max(0, nav.top - this.size + 8),
        };
    }
  }
  route() {
    this.cancelGame("route");
    this.perch = null;
    this.flight = null;
    this.resting = true;
    this.caseStudy = location.hash.startsWith("#/work/");
    this.view.picker = false;
    this.speech.bubble = null;
    this.pendingMandatory = [];
    this.offerRequested = false;
    this.refreshNav();
    this.view.hover = false;
    this.view.pose = undefined;
    this.publish();
    this.resume();
  }
  setLandingCenter(center: boolean) {
    this.landingCenter = center;
    this.landingMove = null;
    this.x = center ? (this.width - this.size) / 2 : this.width - this.size - C.physics.cornerInset;
    this.y = center ? Math.max(0, this.floor - 24) : this.floor;
    this.resume();
  }
  moveLandingToSide(duration: number) {
    this.landingCenter = false;
    // Land on the right with momentum pointed back into the viewport.
    this.direction = -1;
    this.landingMove = {
      fromX: this.x,
      fromY: this.y,
      startedAt: this.now(),
      duration: Math.max(1, duration),
    };
    this.resume();
  }
  setLandingWait(wait: boolean) {
    this.landingWait = wait;
    if (wait) {
      this.speech.bubble = null;
      this.pendingMandatory = [];
      this.offerRequested = false;
      this.view.happy = true;
    } else this.view.happy = false;
    this.publish();
    this.resume();
  }
  setContrastTheme(dark: boolean) {
    if (this.view.dark === dark) return;
    this.view.dark = dark;
    this.publish();
  }
  sayFirstProject() {
    this.emit("routeEnter", {
      text: "Check out the first project. It's really good.",
      chance: 1,
      force: true,
    });
  }
  activity(kind: "pointer" | "scroll" | "key", x?: number, y?: number, touch = false) {
    this.lastActivity = this.now();
    if (x !== undefined && y !== undefined) {
      this.pointer = { x, y, touch };
      const near =
        Math.hypot(x - this.x - this.size / 2, y - this.y - this.size / 2) < C.idle.wakeDistance;
      if (this.view.sleeping && near && !this.wakeAt) this.wake();
      this.aim = {
        x: clamp((x - this.x - this.size / 2) / C.pointer.nearDistance, -1, 1),
        y: clamp((y - this.y - this.size / 2) / C.pointer.nearDistance, -1, 1),
      };
    } else if (this.view.sleeping && !this.wakeAt && kind !== "key") this.wake();
    if (
      !this.view.hover &&
      !this.view.picker &&
      !this.view.sleeping &&
      !this.caseStudy &&
      !this.view.dragging
    ) {
      this.view.pose = {
        yaw: this.aim.x * C.visuals.glanceYaw,
        pitch: -this.aim.y * C.visuals.poseRoll,
        roll: 0,
      };
      this.publish();
    }
    this.resume();
  }
  hover(entered: boolean) {
    this.view.hover = entered;
    this.hoverAt = entered ? this.now() : 0;
    if (!entered && !this.down) this.picker(false);
    this.view.pose = entered ? { yaw: 0, pitch: 0, roll: 0 } : undefined;
    this.publish();
    this.resume();
  }
  picker(open: boolean) {
    this.view.picker = open;
    if (open) {
      this.cancelGame("picker");
      if (!this.speech.bubble?.accessory) this.speech.bubble = null;
    }
    this.publish();
    this.resume();
  }
  pickerGaze(x: number) {
    this.view.pose = {
      yaw: clamp(
        (x - this.x - this.size / 2) / C.visuals.pickerRange,
        -C.visuals.pickerClamp,
        C.visuals.pickerClamp,
      ),
      pitch: C.visuals.pickerPitch,
      roll: 0,
    };
    this.publish();
  }
  accessory(id: AccessoryId) {
    if (id === "headphones") this.view.headphones = !this.view.headphones;
    else {
      this.view.hat = id;
      if (id === "none") this.view.headphones = false;
    }
    this.view.happy = true;
    this.reactionUntil = this.now() + C.visuals.happyDuration;
    this.emit("accessoryChange", {
      id: id === "headphones" && !this.view.headphones ? "none" : id,
      slot: id === "headphones" ? "headphones" : "hat",
    });
  }
  pointerDown(x: number, y: number) {
    prepareMascotAudio();
    this.landingCenter = false;
    this.landingMove = null;
    this.dropRecoveryAt = null;
    this.view.effect = "";
    this.effectUntil = 0;
    this.activity("pointer", x, y);
    this.down = { x, y, t: this.now() };
    this.samples = [this.down];
    this.shake = new ShakeDetector();
    this.flight = null;
    this.wakeAt = 0;
    this.view.sleeping = false;
    this.heldAt = this.now();
    this.heldOrigin = this.down;
    this.heldFired = false;
    this.longFired = false;
    this.resume();
    return { x: this.x, y: this.y };
  }
  pointerMove(x: number, y: number, origin: { x: number; y: number }) {
    const now = this.now(),
      sample = { x, y, t: now };
    this.samples.push(sample);
    this.samples = this.samples.filter((s) => now - s.t <= C.pointer.sampleWindow);
    if (!this.down) return;
    const distance = Math.hypot(x - this.down.x, y - this.down.y);
    if (distance > C.pointer.dragThreshold) {
      if (!this.view.dragging) {
        this.cancelGame("drag");
        this.view.dragging = true;
        this.resting = false;
        this.view.picker = false;
        this.perch = null;
        this.emit("pickup");
      }
      this.x = clamp(
        origin.x + x - this.down.x,
        this.safe.left,
        this.width - this.size - this.safe.right,
      );
      this.y = clamp(origin.y + y - this.down.y, 0, this.height - this.size);
      this.emit("dragMove");
      if (this.shake.add(sample)) this.emit("shake");
      if (
        this.heldOrigin &&
        Math.hypot(x - this.heldOrigin.x, y - this.heldOrigin.y) > C.pointer.heldDistance
      ) {
        this.heldAt = now;
        this.heldOrigin = sample;
      }
    }
    this.resume();
  }
  pointerUp(x: number, y: number, cancelled = false) {
    if (!this.down) return;
    const now = this.now(),
      distance = Math.hypot(x - this.down.x, y - this.down.y),
      duration = now - this.down.t;
    const dragged = this.view.dragging;
    this.down = null;
    this.view.dragging = false;
    if (dragged) {
      this.emit("release");
      const velocity = cancelled ? { x: 0, y: 0 } : releaseVelocity(this.samples, now);
      const nav = this.navs.find(
        (r) => x >= r.left && x <= r.right && y >= r.top - 40 && y <= r.bottom,
      );
      if (nav)
        this.perch = {
          left: nav.left,
          right: nav.right - this.size,
          top: Math.max(0, nav.top - this.size + 8),
        };
      if (
        !nav &&
        !cancelled &&
        Math.hypot(velocity.x, velocity.y) > C.physics.throwSpeed &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        this.flight = {
          x: this.x,
          y: this.y,
          vx: velocity.x,
          vy: velocity.y,
          bounces: 0,
          distance: 0,
          lastEdge: -Infinity,
        };
        this.throws++;
        this.emit("throw");
        if (C.games.throwMilestones.includes(this.throws))
          this.emit("gameEnd", { pool: "games.throwCount", value: this.throws });
      } else this.land();
    } else if (!cancelled && distance < C.pointer.tapDistance && duration < C.pointer.tapTime) {
      if (this.games.active === "catch" || this.games.active === "hide") this.finishGame(true);
      else {
        const tier = this.pokes.poke(now);
        if (tier) {
          this.effect("squish");
          if (tier < 5) this.face?.event({ type: "poke", at: now, value: tier });
          if (tier >= 5 || Math.random() < C.pointer.earlyPokeChance)
            this.emit("poke", { text: L.poke[tier - 1], mandatory: tier >= 5, value: tier });
          if (tier === 6) {
            this.view.pose = { yaw: -C.visuals.sulkYaw, pitch: 0, roll: 0 };
            this.effect("sulk");
          }
        }
      }
    }
    this.publish();
    this.resume();
  }
  private land() {
    const f = this.flight;
    if (f) {
      const best = Number(storageRead("best:bounces") || 0);
      if (f.bounces >= 3 && f.bounces > best) {
        storageWrite("best:bounces", String(f.bounces));
        this.emit("gameEnd", { pool: "games.bounceRecord", value: f.bounces });
      }
      const distance = Number(storageRead("best:distance") || 0);
      if (f.distance > distance) storageWrite("best:distance", String(Math.round(f.distance)));
    }
    this.flight = null;
    this.resting = true;
    this.view.sleeping = false;
    this.wakeAt = 0;
    this.dropRecoveryAt = this.now();
    this.lastActivity = this.now();
    this.emit("rest");
    this.effect("drop-shake");
    this.effectUntil = this.now() + C.physics.dropRecovery;
    // Only event-time DOM lookup, outside the animation loop.
    queueMicrotask(() => {
      if (this.destroyed) return;
      const old = this.root.style.visibility;
      this.root.style.visibility = "hidden";
      const under = document.elementFromPoint(this.x + this.size / 2, this.y + this.size / 2);
      this.root.style.visibility = old;
      if (under?.closest("p,h1,h2,h3,h4,li,blockquote"))
        this.emit("rest", { pool: "overText", id: "overText" });
    });
  }
  private wake() {
    this.view.sleeping = false;
    this.wakeAt = 0;
    this.emit("wake");
  }
  private bounds() {
    return {
      left: this.safe.left + C.physics.safeMargin,
      top: this.safe.top + C.physics.safeMargin,
      right: this.width - this.size - this.safe.right - C.physics.safeMargin,
      bottom: this.height - this.size - this.safe.bottom - C.physics.safeMargin,
    };
  }
  offer() {
    const now = this.now();
    if (this.landingWait || this.view.picker || this.view.dragging || this.view.sleeping) return false;
    if (!this.games.offer(now)) return false;
    const did = this.speech.react({ type: "gameOffer", at: now, mandatory: true }, this.context());
    if (!did) this.games.offerUntil = 0;
    this.publish();
    return did;
  }
  dismissOffer() {
    this.games.suppress(this.now());
    if (this.speech.bubble?.offer) this.speech.bubble = null;
    this.publish();
  }
  startGame(game: Game) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (this.view.picker || this.view.dragging) return;
    if (game === "party" && reduced) {
      this.effect("glow");
      return;
    }
    if (!this.games.start(game, this.now(), reduced)) return;
    this.gameOrigin = { x: this.x, y: this.y };
    this.flight = null;
    this.wakeAt = 0;
    this.view.sleeping = false;
    this.view.hover = false;
    this.speech.bubble = null;
    const pool =
      game === "catch"
        ? "games.catchStart"
        : game === "hide"
          ? "games.hideStart"
          : "easter.partyStart";
    this.emit("gameStart", { pool });
    if (game === "hide") {
      const side = Math.floor(Math.random() * 4),
        b = this.bounds(),
        hidden = this.size * C.games.hideFraction;
      this.hideTarget = {
        x:
          side === 0
            ? -hidden
            : side === 1
              ? this.width - this.size + hidden
              : clamp(this.x, b.left, b.right),
        y:
          side === 2
            ? -hidden
            : side === 3
              ? this.height - this.size + hidden
              : clamp(this.y, b.top, b.bottom),
      };
    }
    if (game === "party")
      this.partyParticles = Array.from(
        { length: Math.min(C.games.confettiCount, C.games.confettiMax) },
        () => ({
          x: Math.random() * this.width,
          y: -Math.random() * this.height,
          vx: (Math.random() - 0.5) * C.games.confettiSpeed,
          vy: Math.random() * C.games.confettiSpeed,
          color: ["#9aa5ee", "#e5b94e", "#e7779a", "#73c7a1"][Math.floor(Math.random() * 4)],
        }),
      );
    this.publish();
    this.resume();
  }
  cancelGame(reason: "picker" | "drag" | "route") {
    if (this.games.active) this.returnGameOrigin();
    this.games.cancel(reason);
    this.partyParticles = [];
    this.catchTarget = this.hideTarget = null;
    if (this.speech.bubble?.offer) this.speech.bubble = null;
    this.publish();
  }
  private returnGameOrigin() {
    if (this.gameOrigin) {
      this.x = this.gameOrigin.x;
      this.y = this.gameOrigin.y;
    }
    this.gameOrigin = null;
  }
  finishGame(won: boolean) {
    const game = this.games.active;
    if (!game) return;
    const elapsed = this.now() - this.games.started;
    const pool =
      game === "catch"
        ? won
          ? "games.catchWin"
          : "games.catchLose"
        : game === "hide"
          ? won
            ? "games.hideFound"
            : "games.hideEnd"
          : "easter.partyStart";
    if (won && game !== "party") {
      const best = Number(storageRead("best:" + game) || Infinity);
      if (elapsed < best) storageWrite("best:" + game, String(Math.round(elapsed)));
    }
    this.games.end();
    this.partyParticles = [];
    this.catchTarget = this.hideTarget = null;
    this.returnGameOrigin();
    const selected = this.speech.chooseLine(pool),
      meta = typeof selected === "string" ? { text: selected } : selected;
    const line = meta.text + (won ? " · " + (elapsed / 1000).toFixed(1) + "s" : "");
    this.emit("gameEnd", {
      pool,
      text: line,
      expression: meta.expression,
      intensity: meta.intensity,
      id: game === "catch" && won ? "catchWin" : game === "hide" && won ? "hideFound" : undefined,
    });
    this.publish();
  }
  private tick = (now: number) => {
    this.raf = 0;
    if (this.destroyed || document.hidden) return;
    const dt = Math.min(C.physics.frameMax, (now - (this.last || now)) / 1000);
    this.last = now;
    const tasks = this.taskQueue.filter((t) => now >= t.at);
    this.taskQueue = this.taskQueue.filter((t) => now < t.at);
    for (const task of tasks) task.fn();
    this.speech.expire(now);
    if (this.dropRecoveryAt !== null && now - this.dropRecoveryAt >= C.physics.dropRecovery) {
      this.dropRecoveryAt = null;
      this.lastActivity = now;
    }
    if (
      this.pendingMandatory.length &&
      !this.landingWait &&
      !this.view.picker &&
      now - this.speech.last >= C.speech.gap
    ) {
      const event = this.pendingMandatory.shift()!;
      this.bus.emit({ ...event, at: now });
    }
    if (this.effectUntil && now >= this.effectUntil) {
      this.view.effect = "";
      this.effectUntil = 0;
    }
    if (this.reactionUntil && now >= this.reactionUntil) {
      this.view.happy = false;
      this.reactionUntil = 0;
    }
    if (this.wakeAt && now >= this.wakeAt) this.wake();
    if (
      this.down &&
      !this.view.dragging &&
      !this.longFired &&
      now - this.down.t >= C.pointer.longPress
    ) {
      this.longFired = true;
      this.emit("longPress");
      if (!this.firstLong) {
        this.firstLong = true;
        this.offerRequested = true;
      }
    }
    if (
      this.offerRequested &&
      !this.landingWait &&
      !this.down &&
      !this.view.dragging &&
      !this.view.picker &&
      !this.view.sleeping &&
      now - this.speech.last >= C.speech.gap
    ) {
      if (this.offer()) this.offerRequested = false;
    }
    if (
      this.down &&
      this.view.dragging &&
      !this.heldFired &&
      now - this.heldAt >= C.pointer.heldLong
    ) {
      this.heldFired = true;
      this.emit("heldLong");
    }
    if (
      this.hoverAt &&
      !this.down &&
      now - this.hoverAt >= C.pointer.hoverDelay &&
      now - this.hoverSpoken >= C.pointer.hoverCooldown
    ) {
      this.hoverSpoken = now;
      this.emit("pointerHoverGhost");
    }
    if (
      !this.view.sleeping &&
      !this.down &&
      !this.games.active &&
      !this.landingWait &&
      now - this.lastActivity >= C.idle.sleep
    ) {
      this.view.sleeping = true;
      this.emit("idleStart");
      this.emit("sleep");
    }
    if (this.games.offerUntil && now >= this.games.offerUntil) {
      this.games.suppress(now);
      if (this.speech.bubble?.offer) this.speech.bubble = null;
    }
    if (
      !this.landingWait &&
      now - this.born >= C.games.offerAfter &&
      now - this.lastAmbientOffer >= C.games.offerEvery &&
      now >= this.speech.nextAmbient
    ) {
      this.lastAmbientOffer = now;
      if (Math.random() < C.probability.gameOffer) this.offer();
    }
    const worn = [
      ...(this.view.hat !== "none" ? [this.view.hat] : []),
      ...(this.view.headphones ? ["headphones"] : []),
    ];
    if (!this.landingWait)
      this.speech.ambient(now, this.context(), worn, now - this.lastActivity >= C.ambient.longIdle);
    if (this.flight) {
      const previousBounces = this.flight.bounces;
      const hit = advanceFlight(this.flight, dt, this.bounds(), now);
      this.x = this.flight.x;
      this.y = this.flight.y;
      if (hit.impact) {
        this.impactAt = now;
        this.impactPower = Math.min(C.physics.squashMax, hit.speed / C.physics.maxSpeed);
        this.impactOrigin = { x: this.x + this.size / 2, y: this.y + this.size / 2 };
        if (hit.hard) this.emit(hit.corner ? "cornerHit" : "edgeHit");
        if (previousBounces < 3 && this.flight.bounces >= 3) this.emit("bounce", { value: 3 });
      }
      if (hit.stopped) {
        this.schedule(0, () => this.land());
        this.flight.vx = this.flight.vy = 0;
      }
    } else if (this.games.active) this.stepGame(now, dt);
    else if (!this.view.dragging) {
      let floor = this.perch?.top ?? this.floor,
        left = this.perch?.left ?? this.bounds().left,
        right = this.perch?.right ?? this.bounds().right;
      if (this.caseStudy) {
        this.x = this.width - this.size - C.physics.cornerInset;
        this.y = floor;
      } else if (this.landingMove) {
        const progress = clamp((now - this.landingMove.startedAt) / this.landingMove.duration, 0, 1);
        const eased = progress < 0.5
          ? 16 * progress * progress * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 5) / 2;
        const targetX = this.width - this.size - C.physics.cornerInset;
        this.x = this.landingMove.fromX + (targetX - this.landingMove.fromX) * eased;
        this.y = this.landingMove.fromY + (floor - this.landingMove.fromY) * eased;
        if (progress >= 1) this.landingMove = null;
      } else {
        if (this.landingCenter) {
          this.x = (this.width - this.size) / 2;
          this.y = Math.max(0, this.floor - 24);
        } else {
          if (
            !this.view.hover &&
            !this.view.picker &&
            !this.view.sleeping &&
            this.dropRecoveryAt === null &&
            !this.down &&
            !matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            this.x += this.direction * C.physics.roamSpeed * dt;
            if (this.x <= left || this.x >= right) {
              this.x = clamp(this.x, left, right);
              this.direction *= -1;
              this.emit("edgeHit");
            }
          }
          this.y += (floor - this.y) * Math.min(1, dt * C.physics.returnSpring);
        }
      }
    }
    if (this.view.headphones && !this.view.sleeping && !this.view.dragging && now >= this.noteAt) {
      this.noteAt = now + C.idle.noteEvery;
      this.root.dataset.note = "true";
      this.schedule(C.idle.noteDuration, () => {
        delete this.root.dataset.note;
      });
    }
    this.draw(now, dt);
    if (this.lastBubble !== this.speech.bubble) {
      this.lastBubble = this.speech.bubble;
      this.publish();
    }
    const floor = this.perch?.top ?? this.floor;
    const moving =
      (this.face && !matchMedia("(prefers-reduced-motion: reduce)").matches) ||
      this.landingMove ||
      this.flight ||
      this.games.active ||
      this.view.dragging ||
      this.effectUntil ||
      this.reactionUntil ||
      this.speech.bubble ||
      Math.abs(this.y - floor) > C.idle.restThreshold ||
      (!this.caseStudy &&
        !this.view.hover &&
        !this.view.sleeping &&
        !this.view.picker &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (moving) {
      if (!this.raf) this.raf = requestAnimationFrame(this.tick);
    } else this.timer = window.setTimeout(() => this.resume(), C.idle.activityCheck);
  };
  private stepGame(now: number, dt: number) {
    const game = this.games.active,
      elapsed = now - this.games.started,
      b = this.bounds();
    if (game === "catch") {
      const duration = this.pointer.touch ? C.games.catchTouch : C.games.catchDesktop;
      if (elapsed >= duration) {
        this.finishGame(false);
        return;
      }
      const near =
        Math.hypot(
          this.pointer.x - this.x - this.size / 2,
          this.pointer.y - this.y - this.size / 2,
        ) < C.games.catchDistance;
      if (
        (this.pointer.touch && now >= this.games.nextHop) ||
        (!this.pointer.touch && near && !this.down)
      ) {
        this.games.nextHop = now + C.games.touchHop;
        if (now - this.fledAt >= C.games.touchHop) {
          this.fledAt = now;
          this.emit("gameStart", { pool: "games.catchFlee", chance: 0 });
        }
        let dx = this.x + this.size / 2 - this.pointer.x,
          dy = this.y + this.size / 2 - this.pointer.y;
        // If the pointer is exactly on the mascot, take a small step opposite its facing.
        if (Math.hypot(dx, dy) < 1) {
          dx = -this.direction;
          dy = 0;
        }
        const norm = Math.hypot(dx, dy) || 1;
        // Move a short, bounded distance away from the pointer; never snap to another edge.
        const target = {
          x: clamp(this.x + (dx / norm) * C.games.catchEscape, b.left, b.right),
          y: clamp(this.y + (dy / norm) * C.games.catchEscape, b.top, b.bottom),
        };
        this.catchTarget = target;
      }
      if (this.catchTarget) {
        const dx = this.catchTarget.x - this.x,
          dy = this.catchTarget.y - this.y,
          distance = Math.hypot(dx, dy) || 1,
          step = Math.min(distance, C.games.catchSpeed * dt, distance * C.games.catchSpring * dt);
        this.x += (dx / distance) * step;
        this.y += (dy / distance) * step;
      }
    } else if (game === "hide") {
      if (elapsed >= C.games.hideEnd) {
        this.finishGame(false);
        return;
      }
      if (elapsed >= C.games.hideHint && !this.games.hinted) {
        this.games.hinted = true;
        this.emit("gameEnd", { pool: "games.hideHint" });
      }
      if (this.hideTarget) {
        this.x += (this.hideTarget.x - this.x) * Math.min(1, dt * C.games.catchSpring);
        this.y += (this.hideTarget.y - this.y) * Math.min(1, dt * C.games.catchSpring);
      }
    } else if (game === "party" && elapsed >= C.games.partyDuration) this.finishGame(false);
  }
  private draw(now: number, dt: number) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.face?.draw(now, dt, {
      dark: this.view.dark,
      hat: this.view.hat,
      headphones: this.view.headphones,
      asleep: this.view.sleeping,
      dragged: this.view.dragging,
      picker: this.view.picker,
      hover: this.view.hover,
      caseStudy: this.caseStudy,
      pose: this.view.pose,
      x: this.x,
      y: this.y,
      gazeX: this.aim.x,
      gazeY: this.aim.y,
      bubble: this.speech.bubble,
      expression: this.dropRecoveryAt !== null
        ? (now - this.dropRecoveryAt < C.physics.dropShake ? "neutral" : "dizzy")
        : this.landingWait ? "happy" as Expression : undefined,
    });
    const party = this.games.active === "party";
    const hop =
      party && !reduced
        ? -Math.abs(Math.sin(((now - this.games.started) / C.games.partyBeat) * Math.PI)) *
          C.visuals.hopHeight
        : 0;
    this.root.style.transform =
      "translate3d(" + this.x.toFixed(2) + "px," + (this.y + hop).toFixed(2) + "px,0)";
    this.root.style.opacity = this.games.active === "hide" ? String(C.games.hideOpacity) : "1";
    const impact =
      Math.max(0, 1 - (now - this.impactAt) / C.physics.impactDuration) * this.impactPower;
    this.body.style.scale = reduced || this.face ? "1" : 1 + impact + " " + (1 - impact);
    this.root.dataset.party = party ? "true" : "false";
    if (this.speech.bubble) {
      this.bubble.dataset.fading =
        now >= this.speech.bubble.until - C.speech.fade ? "true" : "false";
      const tip = this.speech.bubble.tip;
      const position = placeBubble(
        this.x,
        this.y,
        this.size,
        this.bubbleBox.width,
        this.bubbleBox.height,
        this.width,
        this.height,
        this.view.picker && this.speech.bubble.accessory,
      );
      // Keeping the lag below a pixel prevents a short edge quip detaching from him.
      const previous = this.bubblePosition || position,
        k = reduced ? 1 : Math.min(1, dt * C.speech.spring);
      this.bubblePosition = {
        left: previous.left + (position.left - previous.left) * k,
        top: previous.top + (position.top - previous.top) * k,
      };
      this.bubble.style.transform =
        "translate3d(" + this.bubblePosition.left + "px," + this.bubblePosition.top + "px,0)";
      this.bubble.dataset.side = position.side;
      this.bubble.style.setProperty("--ghost-tail", position.tail + "px");
      this.bubble.style.setProperty(
        "--ghost-bubble-width",
        (tip ? C.speech.tipWidth : C.speech.width) + "px",
      );
    } else this.bubblePosition = null;
    const ctx = this.effectContext;
    if (ctx) {
      ctx.clearRect(0, 0, this.width, this.height);
      this.canvas.hidden = !party && now - this.impactAt > C.physics.impactDuration;
      if (party && !reduced) {
        for (const p of this.partyParticles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += C.games.confettiGravity * dt;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, 4, 6);
        }
      }
      if (impact && !reduced) {
        ctx.fillStyle = this.view.dark ? "#f2f2f2" : "#111";
        ctx.globalAlpha = 1 - (now - this.impactAt) / C.physics.impactDuration;
        for (let i = 0; i < C.visuals.particleCount; i++) {
          const angle = (i / C.visuals.particleCount) * Math.PI * 2,
            r = ((now - this.impactAt) / C.physics.impactDuration) * C.visuals.particleSpread;
          ctx.beginPath();
          ctx.arc(
            this.impactOrigin.x + Math.cos(angle) * r,
            this.impactOrigin.y + Math.sin(angle) * r,
            C.visuals.particleRadius,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    // Snapshot pose changes are event-driven, never React updates at frame rate.
  }
  resetGames() {
    this.cancelGame("route");
    this.throws = 0;
    this.pokes.times = [];
    this.pokes.sulkUntil = 0;
    this.games.suppressedUntil = 0;
    this.games.offered = false;
    this.pendingMandatory = [];
    this.publish();
  }
  debugFire(type: EventName) {
    if (type === "gameOffer") {
      this.offer();
      return;
    }
    if (type === "sleep") {
      this.view.sleeping = true;
      this.publish();
    }
    if (type === "wake") {
      this.wake();
      return;
    }
    if (type === "sectionTip")
      this.emit(type, { text: "A section tip lives just above me.", force: this.speech.force });
    else
      this.emit(type, {
        id: type === "themeChange" ? (this.view.dark ? "dark" : "light") : this.view.hat,
        value: 3,
        force: this.speech.force,
      });
  }
  resume = () => {
    if (this.destroyed || document.hidden || this.raf) return;
    clearTimeout(this.timer);
    this.raf = requestAnimationFrame(this.tick);
  };
  destroy() {
    this.destroyed = true;
    stopMascotDragSound();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    for (const fn of this.cleanup) fn();
    this.taskQueue = [];
    this.bus.clear();
    this.face?.destroy();
    this.effectContext?.clearRect(0, 0, this.width, this.height);
  }
}
