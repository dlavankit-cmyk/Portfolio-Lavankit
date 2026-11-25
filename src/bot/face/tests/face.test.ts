import test from "node:test";
import assert from "node:assert/strict";
import { Spring, Blink, FaceModel, mapEvent, talkSample, blend } from "../model";
import { expressionNames } from "../expressions";
import { faceConfig as F } from "../config";
import { blendedEye, blendedMouth } from "../geometry";
import { SpeechEngine, type GhostEvent } from "../../personality/core";

test("critical springs stay finite and bounded across changing targets and long frames", () => {
  const spring = new Spring(0, 0, 1);
  for (let i = 0; i < 3000; i++) {
    const target = i % 100 < 50 ? 1 : 0;
    const value = spring.step(target, i % 40 === 0 ? 1 : 1 / 60);
    assert.ok(Number.isFinite(value) && value >= 0 && value <= 1);
  }
  for (let i = 0; i < 120; i++) spring.step(0.5, 1 / 60);
  assert.ok(Math.abs(spring.value - 0.5) < 0.0001);
});
test("blinks have deterministic close/open timing, sleep and double-blink scheduling", () => {
  const blink = new Blink(() => 0.5);
  const time = (F.blinkMin + F.blinkMax) / 2;
  assert.equal(blink.sample(time - 1), 0);
  assert.equal(blink.sample(time), 0);
  assert.ok(blink.sample(time + F.blinkClose / 2) > 0.49);
  assert.equal(blink.sample(time + F.blinkClose), 1);
  assert.equal(blink.sample(time + F.blinkClose + F.blinkOpen + 1), 0);
  assert.equal(blink.sample(time + 1000, false, true), 1);
  const double = new Blink(() => 0);
  double.sample(F.blinkMin);
  const next = double.next;
  assert.ok(next < F.blinkMin * 2);
  assert.equal(double.sample(next), 0);
});
test("seeded mouth sync is deterministic and ends hidden after its hold and fade", () => {
  const text = "Oh! Is that you?";
  for (let t = 0; t < 4000; t += 43) {
    assert.deepEqual(talkSample(text, 0, 3000, t, 8), talkSample(text, 0, 3000, t, 8));
    const sample = talkSample(text, 0, 3000, t, 8);
    assert.ok(sample.visibility >= 0 && sample.visibility <= 1);
    assert.ok(Number.isFinite(sample.height));
  }
  assert.equal(talkSample(text, 0, 3000, 0).visibility, 0);
  assert.equal(talkSample(text, 0, 3000, 3500).visibility, 0);
  assert.ok(talkSample(text, 0, 3000, 3100).height < 1);
});
test("all expression blends have bounded weights and finite fixed-topology paths", () => {
  const model = new FaceModel();
  for (const name of expressionNames) {
    model.set(name, 0);
    for (let i = 0; i < 45; i++) {
      const frame = model.step(i * 16, 1 / 60, { expression: name });
      const values = Object.values(frame.weights);
      assert.ok(values.every((w) => Number.isFinite(w) && w >= 0 && w <= 1));
      assert.ok(Math.abs(values.reduce((a, b) => a + b, 0) - 1) < 1e-6);
      for (const mix of frame.eyeMix) {
        const points = blendedEye(mix);
        assert.equal(points.length, F.points);
        assert.ok(points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
      }
      const mouth = blendedMouth(
        frame.mouthMix,
        frame.pose.mouth.width,
        frame.pose.mouth.height,
        frame.pose.mouth.curve,
        frame.pose.mouth.skew,
      );
      assert.equal(mouth.length, F.points);
      assert.ok(mouth.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    }
  }
});
test("neutral rests with no mouth, no accents and exact approved pose parameters", () => {
  const frame = new FaceModel().step(0, 0, {
    freeze: true,
    neutralLock: true,
    expression: "neutral",
  });
  assert.equal(frame.pose.mouth.visibility, 0);
  assert.equal(frame.talk.visibility, 0);
  assert.equal(frame.pose.left.width, 1);
  assert.equal(frame.pose.left.height, 1);
  assert.deepEqual(frame.hem, [0, 0, 0]);
  assert.equal(frame.body.sx, 1);
  assert.equal(frame.body.sy, 1);
});
test("every requested event category maps to an expression, including accessory and game variants", () => {
  const examples: Partial<GhostEvent>[] = [
    ...[
      "pickup",
      "heldLong",
      "shake",
      "throw",
      "edgeHit",
      "cornerHit",
      "rest",
      "longPress",
      "pointerHoverGhost",
      "idleStart",
      "sleep",
      "wake",
      "tabVisible",
      "scrollFast",
      "scrollBottom",
      "release",
    ].map((type) => ({ type: type as GhostEvent["type"] })),
    { type: "rest", pool: "overText" },
    { type: "bounce", value: 3 },
    ...[1, 2, 3, 4, 5, 6].map((value) => ({ type: "poke" as const, value })),
    ...["dark", "light"].map((id) => ({ type: "themeChange" as const, id })),
    ...["crown", "party", "beret", "beanie", "headphones", "none"].map((id) => ({
      type: "accessoryChange" as const,
      id,
    })),
    { type: "sectionTip" },
    { type: "gameStart", pool: "games.catchStart" },
    { type: "gameStart", pool: "games.hideStart" },
    { type: "gameEnd", id: "catchWin" },
    { type: "gameEnd", id: "hideFound" },
    ...["easter.boo", "easter.crown", "easter.partyStart"].map((pool) => ({
      type: "easterEgg" as const,
      pool,
    })),
  ];
  for (const sample of examples) {
    const event = { at: 0, ...sample } as GhostEvent;
    const reaction = mapEvent(event);
    assert.ok(reaction, event.type + " " + event.id);
    assert.ok(expressionNames.includes(reaction.expression));
  }
});
test("line objects retain their expression metadata without changing bubble timings", () => {
  const engine = new SpeechEngine(() => 0),
    context = { dragged: false, asleep: false, picker: false, game: false, visible: true };
  assert.equal(
    engine.react(
      { type: "pickup", at: 0, text: "Handle with care", expression: "worried", intensity: 0.6 },
      context,
    ),
    true,
  );
  assert.equal(engine.bubble?.expression, "worried");
  assert.equal(engine.bubble?.intensity, 0.6);
  assert.equal(engine.bubble?.until, Math.max(1800, 1400 + "Handle with care".length * 60));
});
test("reduced motion removes continuous body bob, ripple and gestures", () => {
  const frame = new FaceModel().step(3000, 1 / 60, { expression: "panicking", reduced: true });
  assert.deepEqual(frame.hem, [0, 0, 0]);
  assert.deepEqual(frame.body, { x: 0, y: 0, roll: 0, sx: 1, sy: 1 });
});

test("metadata from a shuffled line reaches the actual bubble", () => {
  const s = new SpeechEngine(() => 0);
  s.force = true;
  const context = { dragged: false, asleep: false, picker: false, game: false, visible: true };
  let found = false;
  for (let i = 0; i < 6; i++) {
    s.react({ type: "pickup", at: i }, context);
    if (s.bubble?.text === "Please please please") {
      assert.equal(s.bubble.expression, "worried");
      assert.equal(s.bubble.intensity, 0.9);
      found = true;
    }
  }
  assert.ok(found);
});
test("invalid intensity values cannot create negative weights or NaN", () => {
  for (const intensity of [-5, 0, 1, 10, NaN, Infinity]) {
    const f = new FaceModel().step(0, 0, { freeze: true, expression: "happy", intensity });
    assert.ok(Object.values(f.weights).every((w) => Number.isFinite(w) && w >= 0 && w <= 1));
  }
});
