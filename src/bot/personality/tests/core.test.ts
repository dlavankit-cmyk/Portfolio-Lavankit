import test from "node:test";
import assert from "node:assert/strict";
import {
  EventBus,
  ShuffleBag,
  SpeechEngine,
  PokeCounter,
  ShakeDetector,
  releaseVelocity,
  advanceFlight,
  ScrollDetector,
  Games,
  placeBubble,
  type Context,
} from "../core";
import { ghostConfig as C } from "../ghostConfig";
const context: Context = {
  dragged: false,
  asleep: false,
  picker: false,
  game: false,
  visible: true,
};
const random = () => 0.1;

test("event bus unsubscribes and preserves event data", () => {
  const bus = new EventBus();
  let count = 0;
  const off = bus.on((e) => {
    assert.equal(e.type, "pickup");
    count++;
  });
  bus.emit({ type: "pickup", at: 0 });
  off();
  bus.emit({ type: "pickup", at: 1 });
  assert.equal(count, 1);
});
test("shuffle bags exhaust pools before repeating, including across reshuffles", () => {
  const bag = new ShuffleBag(random),
    pool = ["one", "two", "three"];
  let last = "";
  for (let run = 0; run < 10; run++) {
    const batch = Array.from({ length: pool.length }, () => bag.next("p", pool));
    assert.equal(new Set(batch).size, 3);
    assert.notEqual(batch[0], last);
    last = batch[batch.length - 1];
  }
});
test("speech observes cooldown, active-bubble priority and rate limit", () => {
  const s = new SpeechEngine(random);
  assert.equal(s.speak(0, "First", 1, context), true);
  assert.equal(s.speak(100, "Too soon", 5, context), false);
  assert.equal(s.speak(C.speech.gap, "Tip", 5, context, { tip: true }), true);
  s.bubble!.until = C.speech.gap * 3;
  assert.equal(s.speak(C.speech.gap * 2, "Lower", 1, context), false);
  assert.equal(s.speak(C.speech.gap * 3, "Third", 3, context), true);
  assert.equal(s.speak(C.speech.gap * 4, "Fourth", 3, context), false);
  assert.equal(s.speak(60001, "New minute", 3, context), true);
});
test("higher priority can replace a long bubble after the minimum gap", () => {
  const s = new SpeechEngine(random);
  s.speak(0, "x".repeat(100), 1, context, { tip: true });
  assert.equal(s.speak(C.speech.gap, "Important", 5, context, { tip: true }), true);
  assert.equal(s.bubble?.text, "Important");
});
test("picker suppresses speech except an accessory choice and hidden tabs stay silent", () => {
  const s = new SpeechEngine(random);
  assert.equal(s.speak(0, "No", 5, { ...context, picker: true }), false);
  assert.equal(s.speak(0, "New hat", 3, { ...context, picker: true }, { accessory: true }), true);
  assert.equal(s.speak(10000, "Hidden", 5, { ...context, visible: false }), false);
});
test("quips are capped at eight words; tips retain their longer copy", () => {
  const s = new SpeechEngine(random);
  const text = "one two three four five six seven eight nine ten";
  s.speak(0, text, 1, context);
  assert.equal(s.bubble?.text.split(" ").length, 8);
  s.speak(10000, text, 5, context, { tip: true });
  assert.equal(s.bubble?.text, text);
});
test("poke tiers sulk for four seconds and reset after twenty seconds", () => {
  const p = new PokeCounter();
  for (let i = 1; i <= 6; i++) assert.equal(p.poke(i * 100), i);
  assert.equal(p.poke(1000), 0);
  assert.equal(p.poke(5000), 0);
  assert.equal(p.poke(25000), 1);
});
test("shake requires four meaningful reversals inside its time window", () => {
  const s = new ShakeDetector();
  const flags = [0, 12, 0, 12, 0, 12].map((x, i) => s.add({ x, y: 0, t: i * 100 }));
  assert.equal(flags.filter(Boolean).length, 1);
  const slow = new ShakeDetector();
  assert.equal(
    [0, 12, 0, 12, 0, 12].some((x, i) => slow.add({ x, y: 0, t: i * 1000 })),
    false,
  );
});
test("release estimate uses recent weighted samples and rejects a stale fling", () => {
  assert.deepEqual(
    releaseVelocity(
      [
        { x: 0, y: 0, t: 0 },
        { x: 10, y: 0, t: 50 },
        { x: 30, y: 10, t: 100 },
      ],
      100,
    ),
    { x: 1000 / 3, y: 400 / 3 },
  );
  assert.deepEqual(
    releaseVelocity(
      [
        { x: 0, y: 0, t: 0 },
        { x: 100, y: 0, t: 50 },
      ],
      500,
    ),
    { x: 0, y: 0 },
  );
});
test("flight is frame-rate independent with edge and corner classification", () => {
  const bounds = { left: 0, top: 0, right: 300, bottom: 600 };
  const f = { x: 295, y: 100, vx: 1000, vy: 0, distance: 0, bounces: 0, lastEdge: -Infinity };
  const hit = advanceFlight(f, 0.016, bounds, 1000);
  assert.ok(hit.hard && hit.impact && !hit.corner);
  assert.ok(f.vx < 0);
  assert.equal(f.x, 300);
  f.y = 599;
  f.vy = 1000;
  const corner = advanceFlight(f, 0.016, bounds, 1050);
  assert.ok(corner.corner);
  const a = { x: 0, y: 0, vx: 1000, vy: 0, distance: 0, bounces: 0, lastEdge: -Infinity },
    b = { ...a },
    wide = { left: -10000, top: -10000, right: 10000, bottom: 10000 };
  for (let i = 0; i < 60; i++) advanceFlight(a, 1 / 60, wide, (i * 1000) / 60);
  for (let i = 0; i < 120; i++) advanceFlight(b, 1 / 120, wide, (i * 1000) / 120);
  assert.ok(Math.abs(a.vx - b.vx) < 1e-8);
});
test("scroll detects sustained fast movement and respects its cooldown", () => {
  const s = new ScrollDetector();
  let count = 0;
  for (let i = 0; i < 30; i++) count += Number(s.add(i * 400, i * 100 + 1));
  assert.equal(count, 1);
  assert.equal(s.add(12000, 10000), false);
});
test("games enforce one active game, reduced motion and cancellation", () => {
  const g = new Games();
  assert.equal(g.start("catch", 0, true), false);
  assert.equal(g.start("hide", 0, true), true);
  assert.equal(g.start("party", 1), false);
  for (const reason of ["picker", "drag", "route"] as const) {
    g.cancel(reason);
    assert.equal(g.active, null);
    assert.equal(g.start("catch", 100), true);
  }
  assert.equal(g.end(), "catch");
  assert.equal(g.active, null);
});
test("game offers time out and suppression lasts five minutes", () => {
  const g = new Games();
  assert.equal(g.offer(0), true);
  g.suppress(C.games.offerTimeout);
  assert.equal(g.offer(10000), false);
  assert.equal(g.offer(C.games.offerTimeout + C.games.suppress + 1), true);
});
test("bubbles remain within a 360px viewport and short edge quips stay close", () => {
  for (const x of [4, 150, 302])
    for (const y of [4, 300, 650]) {
      const p = placeBubble(x, y, 50, Math.min(220, 360 - 16), 64, 360, 740);
      assert.ok(p.left >= 8 && p.left + 220 <= 352);
      assert.ok(p.top >= 8 && p.top + 64 <= 732);
    }
  const short = placeBubble(4, 650, 50, 38, 28, 360, 740);
  assert.equal(short.left, 10);
  assert.equal(short.side, "above");
});
