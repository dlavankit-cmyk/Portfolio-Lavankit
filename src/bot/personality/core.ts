import { ghostConfig as C } from "./ghostConfig";
import { ghostLines as L } from "./ghostLines";

export const eventNames = [
  "pickup",
  "dragMove",
  "release",
  "throw",
  "edgeHit",
  "cornerHit",
  "bounce",
  "rest",
  "poke",
  "longPress",
  "shake",
  "heldLong",
  "idleStart",
  "sleep",
  "wake",
  "accessoryChange",
  "themeChange",
  "tabHidden",
  "tabVisible",
  "scrollFast",
  "scrollBottom",
  "pointerHoverGhost",
  "sectionTip",
  "routeEnter",
  "hoverTip",
  "gameOffer",
  "gameStart",
  "gameEnd",
  "easterEgg",
] as const;
export type EventName = (typeof eventNames)[number];
export type GhostLine = string | { text: string; expression?: string; intensity?: number };
export type GhostEvent = {
  type: EventName;
  at: number;
  id?: string;
  slot?: string;
  text?: string;
  expression?: string;
  intensity?: number;
  value?: number;
  pool?: string;
  force?: boolean;
  chance?: number;
  mandatory?: boolean;
  x?: number;
  y?: number;
};
export class EventBus {
  private listeners = new Set<(event: GhostEvent) => void>();
  on(fn: (event: GhostEvent) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  emit(event: GhostEvent) {
    for (const fn of this.listeners) fn(event);
  }
  clear() {
    this.listeners.clear();
  }
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export class ShuffleBag {
  private bags = new Map<string, { items: string[]; last: string }>();
  constructor(private random: () => number = Math.random) {}
  next(key: string, lines: readonly string[]) {
    if (!lines.length) return "";
    let bag = this.bags.get(key);
    if (!bag) {
      bag = { items: [], last: "" };
      this.bags.set(key, bag);
    }
    if (!bag.items.length) {
      bag.items = [...lines];
      for (let i = bag.items.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [bag.items[i], bag.items[j]] = [bag.items[j], bag.items[i]];
      }
      if (bag.items.length > 1 && bag.items[bag.items.length - 1] === bag.last)
        [bag.items[0], bag.items[bag.items.length - 1]] = [
          bag.items[bag.items.length - 1],
          bag.items[0],
        ];
    }
    bag.last = bag.items.pop()!;
    return bag.last;
  }
}
export type Bubble = {
  text: string;
  priority: number;
  tip: boolean;
  offer: boolean;
  accessory: boolean;
  start: number;
  until: number;
  expression?: string;
  intensity?: number;
};
export type Context = {
  dragged: boolean;
  asleep: boolean;
  picker: boolean;
  game: boolean;
  visible: boolean;
};
export class SpeechEngine {
  bubble: Bubble | null = null;
  last = -Infinity;
  nextAmbient = 0;
  force = false;
  history: { at: number; text: string; priority: number }[] = [];
  private recent: number[] = [];
  private bag: ShuffleBag;
  constructor(private random: () => number = Math.random) {
    this.bag = new ShuffleBag(random);
    this.scheduleAmbient(0);
  }
  scheduleAmbient(now: number) {
    this.nextAmbient = now + C.ambient.min + this.random() * (C.ambient.max - C.ambient.min);
  }
  lines(path: string): GhostLine[] {
    let node: unknown = L;
    for (const key of path.split(".")) node = (node as Record<string, unknown>)?.[key];
    return Array.isArray(node) ? (node as GhostLine[]) : [];
  }
  pool(path: string): string[] {
    return this.lines(path).map((line) => (typeof line === "string" ? line : line.text));
  }
  choose(path: string) {
    return this.bag.next(path, this.pool(path));
  }
  chooseLine(path: string): GhostLine {
    const text = this.choose(path);
    return (
      this.lines(path).find((line) => (typeof line === "string" ? line : line.text) === text) || ""
    );
  }
  expire(now: number) {
    if (this.bubble && now >= this.bubble.until) this.bubble = null;
  }
  speak(
    now: number,
    text: string,
    priority: number,
    context: Context,
    options: {
      tip?: boolean;
      offer?: boolean;
      accessory?: boolean;
      mandatory?: boolean;
      force?: boolean;
      expression?: string;
      intensity?: number;
    } = {},
  ) {
    this.expire(now);
    const forced = this.force || options.force;
    if (!text || !context.visible || (context.picker && !options.accessory)) return false;
    if (!forced) {
      if (this.bubble && priority <= this.bubble.priority) return false;
      if (now - this.last < C.speech.gap) return false;
      this.recent = this.recent.filter((t) => now - t < 60000);
      if (this.recent.length >= C.speech.perMinute && !options.mandatory) return false;
    }
    const output = options.tip
      ? text.slice(0, C.speech.tipCharacters)
      : text.split(/\s+/).slice(0, C.speech.quipWords).join(" ");
    const duration = options.offer
      ? C.games.offerTimeout
      : clamp(C.speech.base + output.length * C.speech.perCharacter, C.speech.min, C.speech.max);
    this.bubble = {
      text: output,
      priority,
      tip: !!options.tip,
      offer: !!options.offer,
      accessory: !!options.accessory,
      start: now,
      until: now + duration,
      expression: options.expression,
      intensity: options.intensity,
    };
    this.last = now;
    this.recent.push(now);
    this.history.push({ at: now, text: output, priority });
    return true;
  }
  react(event: GhostEvent, context: Context) {
    const { type, at } = event;
    const map: Partial<Record<EventName, string>> = {
      bounce: "bounce3",
      rest: "softLand",
      pointerHoverGhost: "hoverGhost",
      tabVisible: "tabReturn",
    };
    let pool = event.pool || map[type] || type;
    let priority = C.priorities.direct as number,
      tip = false,
      offer = false;
    if (type === "sectionTip") {
      priority = C.priorities.sectionTip;
      tip = true;
    }
    if (type === "hoverTip" || type === "routeEnter") priority = C.priorities.route;
    if (type === "gameStart" || type === "gameEnd" || type === "easterEgg")
      priority = C.priorities.game;
    if (type === "gameOffer") {
      priority = C.priorities.ambient;
      offer = true;
      pool = "offer";
    }
    if (type === "themeChange") pool = "theme." + event.id;
    if (type === "accessoryChange")
      pool = this.pool("accessory." + event.id).length
        ? "accessory." + event.id
        : "accessory.generic";
    if (type === "bounce" && (event.value || 0) < 3) return false;
    if (["dragMove", "release", "idleStart", "sleep", "tabHidden"].includes(type)) return false;
    const chance =
      event.chance ??
      (event.pool === "overText"
        ? C.probability.overText
        : (C.probability[type as keyof typeof C.probability] ??
          (type === "rest"
            ? C.probability.softLand
            : type === "bounce"
              ? C.probability.bounce3
              : 1)));
    if (!event.force && !event.mandatory && !this.force && this.random() > chance) return false;
    const line = event.text || this.chooseLine(pool);
    const meta = typeof line === "string" ? { text: line } : line;
    const text = meta.text.split("{n}").join(String(event.value ?? 0));
    return this.speak(at, text, priority, context, {
      tip,
      offer,
      accessory: type === "accessoryChange",
      mandatory: event.mandatory,
      force: event.force,
      expression: event.expression || meta.expression,
      intensity: event.intensity ?? meta.intensity,
    });
  }
  ambient(now: number, context: Context, worn: string[], idleLong = false) {
    if (
      now < this.nextAmbient ||
      context.dragged ||
      (context.asleep && !idleLong) ||
      context.picker ||
      context.game ||
      !context.visible
    )
      return false;
    this.scheduleAmbient(now);
    const pool = idleLong
      ? "idleLong"
      : this.random() < C.ambient.rareChance
        ? "rare"
        : worn.length && this.random() < C.ambient.accessoryChance
          ? "accessory." + worn[Math.floor(this.random() * worn.length)]
          : "ambient";
    const line = this.chooseLine(pool),
      meta = typeof line === "string" ? { text: line } : line;
    return this.speak(now, meta.text, C.priorities.ambient, context, {
      expression: meta.expression,
      intensity: meta.intensity,
    });
  }
}
export type Sample = { x: number; y: number; t: number };
export function releaseVelocity(samples: Sample[], now: number) {
  const valid = samples.filter((s) => now - s.t <= C.pointer.sampleWindow);
  let x = 0,
    y = 0,
    total = 0;
  for (let i = 1; i < valid.length; i++) {
    const dt = valid[i].t - valid[i - 1].t;
    if (dt <= 0) continue;
    const weight = i;
    x += ((valid[i].x - valid[i - 1].x) / dt) * 1000 * weight;
    y += ((valid[i].y - valid[i - 1].y) / dt) * 1000 * weight;
    total += weight;
  }
  return {
    x: clamp(x / (total || 1), -C.physics.maxSpeed, C.physics.maxSpeed),
    y: clamp(y / (total || 1), -C.physics.maxSpeed, C.physics.maxSpeed),
  };
}
export class ShakeDetector {
  private previous: Sample | undefined;
  private direction = 0;
  private reversals: number[] = [];
  add(sample: Sample) {
    const dx = this.previous ? sample.x - this.previous.x : 0;
    const dy = this.previous ? sample.y - this.previous.y : 0;
    this.previous = sample;
    const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(delta) < C.pointer.shakeMinDelta) return false;
    const next = Math.sign(delta);
    if (this.direction && next !== this.direction) this.reversals.push(sample.t);
    this.direction = next;
    this.reversals = this.reversals.filter((t) => sample.t - t <= C.pointer.shakeWindow);
    if (this.reversals.length >= C.pointer.shakeReversals) {
      this.reversals = [];
      return true;
    }
    return false;
  }
}
export class PokeCounter {
  times: number[] = [];
  sulkUntil = 0;
  private sulked = false;
  poke(now: number) {
    if (now < this.sulkUntil) return 0;
    this.times = this.times.filter((t) => now - t < C.pointer.pokeWindow);
    if (!this.times.length) this.sulked = false;
    if (this.sulked) return 0;
    this.times.push(now);
    const tier = Math.min(6, this.times.length);
    if (tier === 6) {
      this.sulkUntil = now + C.pointer.sulkTime;
      this.sulked = true;
    }
    return tier;
  }
}
export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Flight = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  distance: number;
  bounces: number;
  lastEdge: number;
};
export function advanceFlight(f: Flight, dt: number, b: Bounds, now: number) {
  const oldX = f.x,
    oldY = f.y;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  const horizontal = f.x < b.left || f.x > b.right,
    vertical = f.y < b.top || f.y > b.bottom;
  const speed = Math.hypot(f.vx, f.vy);
  let corner = false;
  if (horizontal || vertical) {
    corner = (horizontal && vertical) || now - f.lastEdge <= C.physics.cornerWindow;
    f.lastEdge = now;
    f.bounces += Number(horizontal) + Number(vertical);
    if (horizontal) {
      f.x = clamp(f.x, b.left, b.right);
      f.vx *= -C.physics.restitution;
    }
    if (vertical) {
      f.y = clamp(f.y, b.top, b.bottom);
      f.vy *= -C.physics.restitution;
    }
  }
  f.distance += Math.hypot(f.x - oldX, f.y - oldY);
  const friction = Math.pow(C.physics.friction, dt * C.physics.scaleRate);
  f.vx *= friction;
  f.vy *= friction;
  return {
    impact: horizontal || vertical,
    corner,
    speed,
    hard: speed >= C.physics.impactSpeed,
    stopped: Math.hypot(f.vx, f.vy) < C.physics.stopSpeed,
  };
}
export class ScrollDetector {
  private last: Sample | undefined;
  private fastSince = 0;
  private fired = -Infinity;
  add(y: number, now: number) {
    const dt = this.last ? now - this.last.t : 0;
    const fast = dt > 0 && (Math.abs(y - this.last!.y) / dt) * 1000 > C.site.scrollSpeed;
    if (!fast) this.fastSince = 0;
    else if (!this.fastSince) this.fastSince = this.last!.t;
    this.last = { x: 0, y, t: now };
    if (
      this.fastSince &&
      now - this.fastSince >= C.site.scrollSustain &&
      now - this.fired > C.site.scrollCooldown
    ) {
      this.fired = now;
      this.fastSince = 0;
      return true;
    }
    return false;
  }
}
export type Game = "catch" | "hide" | "party";
export class Games {
  active: Game | null = null;
  started = 0;
  hinted = false;
  nextHop = 0;
  offerUntil = 0;
  suppressedUntil = 0;
  offered = false;
  start(game: Game, now: number, reduced = false) {
    if (this.active || (reduced && (game === "catch" || game === "party"))) return false;
    this.active = game;
    this.started = now;
    this.hinted = false;
    this.nextHop = now;
    this.offerUntil = 0;
    return true;
  }
  end() {
    const old = this.active;
    this.active = null;
    return old;
  }
  cancel(reason: "picker" | "drag" | "route") {
    void reason;
    this.end();
    this.offerUntil = 0;
  }
  offer(now: number) {
    if (this.active || now < this.suppressedUntil || this.offerUntil) return false;
    this.offerUntil = now + C.games.offerTimeout;
    this.offered = true;
    return true;
  }
  suppress(now: number) {
    this.offerUntil = 0;
    this.suppressedUntil = now + C.games.suppress;
  }
}
export function storageRead(key: string, session = false): string | null {
  try {
    return (session ? sessionStorage : localStorage).getItem("ghost:" + key);
  } catch {
    return null;
  }
}
export function storageWrite(key: string, value: string, session = false) {
  try {
    (session ? sessionStorage : localStorage).setItem("ghost:" + key, value);
  } catch {
    /* Browser storage may be disabled. */
  }
}
export function resetStorage() {
  for (const session of [false, true])
    try {
      const store = session ? sessionStorage : localStorage;
      for (const key of Object.keys(store)) if (key.startsWith("ghost:")) store.removeItem(key);
    } catch {
      /* The in-memory session still works. */
    }
}
export function hashText(text: string) {
  let hash = 0;
  for (const c of text) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  return (hash >>> 0).toString(36);
}

export function placeBubble(
  x: number,
  y: number,
  size: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  avoidAbove = false,
) {
  const margin = C.speech.margin,
    tail = C.speech.tail;
  const center = x + size / 2;
  const preferred = avoidAbove ? "below" : "above";
  const options =
    preferred === "above"
      ? ["above", "below", "left", "right"]
      : ["below", "above", "left", "right"];
  let left = center - width / 2,
    top = y - height - tail,
    side = "above";
  for (const candidate of options) {
    const cx =
      candidate === "left"
        ? x - width - tail
        : candidate === "right"
          ? x + size + tail
          : center - width / 2;
    const cy =
      candidate === "above"
        ? y - height - tail
        : candidate === "below"
          ? y + size + tail
          : y + (size - height) / 2;
    if (
      cx >= margin &&
      cx + width <= viewportWidth - margin &&
      cy >= margin &&
      cy + height <= viewportHeight - margin
    ) {
      left = cx;
      top = cy;
      side = candidate;
      break;
    }
  }
  left = clamp(left, margin, Math.max(margin, viewportWidth - width - margin));
  top = clamp(top, margin, Math.max(margin, viewportHeight - height - margin));
  return { left, top, side, tail: clamp(center - left, tail, width - tail) };
}
