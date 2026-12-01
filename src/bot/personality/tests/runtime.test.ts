import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { GhostRuntime } from "../runtime";
import { ghostConfig as C } from "../ghostConfig";

test("live controller preserves picker slots, drag, sleep, flights, games, routes and teardown", async () => {
  const w = new Window({ url: "https://portfolio.test/?ghostdebug=1" });
  w.document.body.innerHTML =
    '<main id="root"><p>Portfolio stays here</p></main><div id="ghost"><div id="body"></div></div><div id="bubble"></div><canvas></canvas>';
  let clock = 1000,
    next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = {
    window: w,
    document: w.document,
    location: w.location,
    localStorage: w.localStorage,
    sessionStorage: w.sessionStorage,
    innerWidth: 390,
    innerHeight: 844,
    scrollY: 0,
    performance: { now: () => clock },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: w.getComputedStyle.bind(w),
    requestAnimationFrame: (fn: FrameRequestCallback) => {
      frames.set(++next, fn);
      return next;
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    MutationObserver: w.MutationObserver,
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    IntersectionObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    AbortController: w.AbortController,
  };
  for (const [key, value] of Object.entries(globals)) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const canvas = w.document.querySelector("canvas")!;
  canvas.getContext = () => null;
  const root = w.document.getElementById("ghost")!,
    body = w.document.getElementById("body")!,
    bubble = w.document.getElementById("bubble")!;
  let updates = 0;
  const live = w.document.createElement("canvas");
  live.getContext = () => null;
  const r = new GhostRuntime(
    root as unknown as HTMLElement,
    body as unknown as HTMLElement,
    bubble as unknown as HTMLElement,
    canvas as unknown as HTMLCanvasElement,
    () => updates++,
    live as unknown as HTMLCanvasElement,
  );
  const advance = (ms: number) => {
    const end = clock + ms;
    while (clock < end) {
      r.resume();
      clock += Math.min(16, end - clock);
      const pending = [...frames.values()];
      frames.clear();
      for (const fn of pending) fn(clock);
    }
  };
  try {
    assert.equal(frames.size, 1);
    assert.equal(r.floor, 844 - r.size - C.physics.desktopBottom, "mobile uses desktop bottom spacing");
    advance(32);
    const before = r.x;
    advance(1000);
    assert.notEqual(r.x, before);
    r.hover(true);
    const held = r.x;
    advance(500);
    assert.equal(r.x, held);
    r.picker(true);
    r.accessory("crown");
    r.accessory("headphones");
    assert.equal(r.view.hat, "crown");
    assert.equal(r.view.headphones, true);
    r.accessory("beret");
    assert.equal(r.view.headphones, true);
    r.accessory("none");
    assert.equal(r.view.hat, "none");
    assert.equal(r.view.headphones, false);
    r.picker(false);
    r.hover(false);
    const origin = r.pointerDown(250, 700);
    clock += 20;
    r.pointerMove(220, 650, origin);
    clock += 20;
    r.pointerMove(100, 450, origin);
    assert.ok(r.view.dragging);
    r.pointerUp(100, 450);
    assert.ok(r.log.some((e) => e.type === "throw"));
    advance(6000);
    assert.ok(r.log.some((e) => e.type === "rest"));
    assert.equal(r.view.sleeping, false);
    r.startGame("catch");
    assert.equal(r.games.active, "catch");
    r.picker(true);
    assert.equal(r.games.active, null);
    r.picker(false);
    r.startGame("hide");
    assert.equal(r.games.active, "hide");
    const second = r.pointerDown(r.x, r.y);
    clock += 20;
    r.pointerMove(r.x - 10, r.y + 10, second);
    assert.equal(r.games.active, null);
    let expression: string | undefined;
    const face = (r as unknown as { face: { draw: (now: number, dt: number, input: {expression?: string}) => void } }).face;
    const originalDraw = face.draw.bind(face);
    face.draw = (now, dt, input) => { expression = input.expression; originalDraw(now, dt, input); };
    r.pointerUp(200, 300, true);
    assert.equal(r.view.sleeping, false);
    assert.equal(r.view.effect, "drop-shake");
    const landedX = r.x;
    advance(350);
    assert.equal(r.x, landedX, "roaming waits for recovery");
    assert.equal(expression, "neutral", "first shake uses awake eyes");
    advance(200);
    assert.equal(expression, "dizzy", "second shake uses dizzy eyes");
    assert.equal(r.view.sleeping, false);
    advance(1000);
    assert.equal(expression, undefined);
    assert.notEqual(r.x, landedX, "walking resumes after both shakes");
    r.startGame("party");
    assert.equal(r.games.active, "party");
    advance(C.games.partyDuration + 30);
    assert.equal(r.games.active, null);
    r.startGame("hide");
    r.route();
    assert.equal(r.games.active, null);
    assert.equal(w.document.querySelector("main")!.textContent, "Portfolio stays here");
    assert.ok(updates > 0);
    Object.defineProperty(w, "visualViewport", { configurable:true, value:{
      height:700, offsetTop:0, scale:1, addEventListener(){}, removeEventListener(){},
    } });
    r.resize();
    assert.equal(r.floor, 700 - r.size - C.physics.desktopBottom, "ghost follows the visible mobile viewport");
    r.destroy();
    assert.equal(frames.size, 0);
  } finally {
    r.destroy();
    await w.happyDOM.abort();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
