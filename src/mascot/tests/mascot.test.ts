import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { poseFor, jointPoint, limits, STATES, stride, Motion } from "../poses";
import { HomeMascot } from "../HomeMascot";
import { LoaderSequence } from "../LoaderSequence";
import { startMascotSystem } from "../system";

test("all scene poses render finite angles within the illustrated joint limits", () => {
  for (const character of ["peter", "spider"] as const)
    for (const state of STATES) {
      const motion = new Motion();
      for (let frame = 0; frame < 60; frame++) {
        const t = frame / 20,
          p = motion.next(poseFor(character, state, t, t * 0.9, -1, 0.5, t), 1 / 60);
        for (const [joint, v] of Object.entries(p.angles))
          assert.ok(Number.isFinite(v) && Math.abs(v!) <= limits[joint] + 0.001, joint);
      }
    }
});

test("gait keeps each stance ankle planted in world coordinates in either direction", () => {
  for (const dir of [-1, 1])
    for (const side of ["L", "R"]) {
      let previous: { x: number; y: number } | undefined;
      for (let i = 0; i < 50; i++) {
        const phase = i / 100 + (side === "L" ? 0 : 0.5),
          f = poseFor("peter", "walk", 0, phase, dir);
        const ankle = jointPoint("peter", "ankle" + side, f),
          x = ankle.x + phase * stride * dir;
        if (previous)
          assert.ok(
            Math.hypot(x - previous.x, ankle.y - previous.y) < 0.9,
            side + " " + dir + " " + phase,
          );
        previous = { x, y: ankle.y };
      }
    }
});

test("loader shows a suspended pose even on a cached visit, exits on real completion and meets the fade budget", () => {
  for (const [w, h] of [
    [360, 720],
    [390, 844],
    [1440, 900],
  ])
    for (const doneAt of [0, 0.5, 1, 4, 9]) {
      const seq = new LoaderSequence(),
        seen = new Set<string>();
      let ended = false;
      for (let i = 0; i < 900; i++) {
        const now = i / 60,
          complete = now >= doneAt,
          f = seq.step(1 / 60, complete ? 1 : 0.2, complete, w, h);
        seen.add(f.state);
        if (f.state === "hang") {
          assert.ok(f.web > 0.9 && f.x < w * 0.3 && f.y < h * 0.4);
          assert.equal(f.message, "");
        }
        if (f.done) {
          assert.ok(complete && seq.time - seq.completeAt! + 0.2 <= 2.4);
          ended = true;
          break;
        }
      }
      for (const state of ["descend", "hang", "swing", "landing", "hi", "change", "exit"])
        assert.ok(seen.has(state), state);
      assert.ok(ended);
    }
  const late = new LoaderSequence();
  for (let i = 0; i < 520; i++) assert.equal(late.step(1 / 60, 0.9, false, 390, 844).done, false);
  assert.ok(late.step(1 / 60, 1, true, 390, 844).done);
});

test("Peter enters after 500ms, sits, stands, wanders, handles drag, web drop, landing and return", () => {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const home = new HomeMascot();
    home.resize(w, h, 30);
    home.activate();
    assert.equal(home.step(0.49).visible, false);
    assert.equal(home.step(0.02).visible, true);
    assert.ok(home.height === (w < 760 ? 164 : 220));
    const seen = new Set<string>();
    for (let i = 0; i < 2200; i++) {
      const f = home.step(1 / 60);
      seen.add(f.state);
      assert.ok(f.x >= home.homeX - 115);
    }
    for (const s of ["enter", "sit", "stand", "idle", "walk", "return"]) assert.ok(seen.has(s));
    home.pick(home.x, home.y);
    home.drag(-80, -50, w, h);
    assert.equal(home.x, 0);
    assert.equal(home.y, 0);
    home.drag(w / 2, h / 3, w, h);
    home.release();
    let web = false,
      dust = false;
    for (let i = 0; i < 2000; i++) {
      const f = home.step(1 / 60);
      web ||= f.web > 0;
      dust ||= f.dust > 0;
      if (f.state === "idle") break;
    }
    assert.ok(web && dust);
    assert.ok(Math.abs(home.x - home.homeX) < 0.01);
    assert.equal(home.step(0.01, true).state, "idle");
  }
});
function environment() {
  const w = new Window({ url: "https://portfolio.test/" });
  let clock = 0,
    id = 0;
  const frames = new Map<number, FrameRequestCallback>();
  for (const key of [
    "window",
    "document",
    "location",
    "HTMLElement",
    "SVGElement",
    "SVGSVGElement",
    "Event",
    "CustomEvent",
    "PointerEvent",
    "AbortController",
    "getComputedStyle",
    "matchMedia",
    "innerWidth",
    "innerHeight",
  ]) {
    const value = (w as unknown as Record<string, unknown>)[key];
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: typeof value === "function" && /^[a-z]/.test(key) ? value.bind(w) : value,
    });
  }
  Object.defineProperty(globalThis, "performance", {
    configurable: true,
    value: { now: () => clock },
  });
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    configurable: true,
    value: (cb: FrameRequestCallback) => {
      frames.set(++id, cb);
      return id;
    },
  });
  Object.defineProperty(globalThis, "cancelAnimationFrame", {
    configurable: true,
    value: (value: number) => frames.delete(value),
  });
  const tick = (dt = 16) => {
    clock += dt;
    const pending = [...frames.values()];
    frames.clear();
    assert.ok(pending.length <= 1, "one mascot rAF");
    for (const cb of pending) cb(clock);
  };
  return { w, frames, tick };
}

test("integrated system: one loop, loader-to-home replacement, touch capture, theme preservation, visibility and teardown", async () => {
  const { w, frames, tick } = environment();
  document.body.innerHTML = '<div id="intro"></div><main>Portfolio content</main>';
  let complete = false,
    done = 0;
  const system = startMascotSystem({
    loader: document.getElementById("intro"),
    load: () => ({ progress: complete ? 1 : 0.2, complete }),
    onProgress: () => {},
    onLoaderDone: () => {
      done++;
    },
  });
  for (let i = 0; i < 80; i++) tick();
  complete = true;
  for (let i = 0; i < 420; i++) tick();
  assert.equal(done, 1);
  window.dispatchEvent(new Event("intro:done"));
  document.getElementById("intro")!.remove();
  for (let i = 0; i < 230; i++) tick();
  assert.equal(document.querySelectorAll(".ink-character").length, 1);
  const svg = document.querySelector(".ink-character")!;
  assert.equal(svg.classList.contains("ink-peter"), true);
  const root = document.querySelector<HTMLElement>(".mascot-root")!;
  const pointer = (type: string, x: number, y: number) =>
    root.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        button: 0,
        pointerType: "touch",
        clientX: x,
        clientY: y,
        bubbles: true,
      }),
    );
  pointer("pointerdown", 850, 650);
  pointer("pointermove", 550, 350);
  tick();
  assert.equal(system.state, "drag");
  pointer("pointerup", 550, 350);
  for (let i = 0; i < 1000; i++) tick();
  document.documentElement.classList.add("dark");
  assert.equal(document.querySelector(".ink-character"), svg);
  assert.equal(document.querySelector("main")!.textContent, "Portfolio content");
  Object.defineProperty(document, "hidden", { value: true, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(frames.size, 0);
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(frames.size, 1);
  system.destroy();
  assert.equal(frames.size, 0);
  assert.equal(document.querySelectorAll(".ink-character,.mascot-web,.mascot-root").length, 0);
  await w.happyDOM.abort();
});

import { footDepth, ground } from "../poses";
import { drawings } from "../illustration/rig";
import { contactShift, contour } from "../illustration/flex";

test("the rolling sole's floor contact stays planted in both walking directions across 200 frames", () => {
  for (const character of ["peter", "spider"] as const) {
    for (const side of ["L", "R"]) {
      const shoe = drawings[character].layers.flat().find((part) => part.bone === "ankle" + side)!;
      const outline = [
        shoe.shape,
        ...(shoe.marks || []).filter((mark) => mark[0] === "area").map((mark) => mark[3]),
      ].map(contour);
      for (const direction of [-1, 1]) {
        for (let i = 0; i < 200; i++) {
          if ((i + (side === "L" ? 0 : 100)) % 200 >= 108) continue;
          const sample = (phase: number) => {
            const frame = poseFor(character, "walk", 1, phase, direction);
            const ankle = jointPoint(character, "ankle" + side, frame);
            return {
              x: ankle.x + phase * stride * direction,
              roll: (ankle.angle * 180) / Math.PI,
              toe: frame.angles["toe" + side]!,
            };
          };
          const a = sample(i / 200),
            b = sample((i + 1) / 200);
          const expected = contactShift(outline, side, a.toe, a.roll, b.toe, b.roll);
          assert.ok(
            Math.abs(b.x - a.x - expected) < 0.7,
            [character, side, direction, i, b.x - a.x - expected].join(" "),
          );
        }
      }
    }
  }
});
import { Director } from "../Director";
test("200-frame foot cycle clears the floor with a grounded stance", () => {
  for (const c of ["peter", "spider"] as const)
    for (const direction of [-1, 1])
      for (let i = 0; i < 200; i++) {
        const phase = i / 200,
          f = poseFor(c, "walk", 1, phase, direction);
        for (const side of ["L", "R"]) {
          const a = jointPoint(c, "ankle" + side, f),
            depth =
              a.y +
              footDepth(
                c,
                side,
                f.angles["profile" + side]!,
                f.angles["toe" + side]!,
                (a.angle * 180) / Math.PI,
              );
          assert.ok(depth <= ground[c] + 1.2, c + " penetration " + (depth - ground[c]));
          if ((phase + (side === "L" ? 0 : 0.5)) % 1 < 0.54)
            assert.ok(Math.abs(depth - ground[c]) < 1.2, c + " detached " + (depth - ground[c]));
        }
      }
});
test("mask swaps, nonrepeating releases and direct case study entry", () => {
  const d = new Director();
  d.resize(390, 844, 16, []);
  d.transition("loaderEnd");
  const run = (n: number) => {
    for (let i = 0; i < n; i++) d.step(1 / 60);
  };
  run(220);
  d.transition("maskUp");
  run(230);
  assert.equal(d.persona, "spider");
  let previous = "",
    anchor = "";
  for (let i = 0; i < 6; i++) {
    assert.ok(d.pick());
    d.drag(200, 380);
    d.release(300, -20);
    assert.notEqual(d.outcome, previous);
    assert.notEqual(d.anchor, anchor);
    previous = d.outcome;
    anchor = d.anchor;
    run(280);
  }
  d.transition("enterCaseStudy");
  run(230);
  assert.equal(d.stage, "wall");
  d.transition("leaveCaseStudy");
  run(230);
  assert.equal(d.caseStudy, false);
  assert.equal(d.persona, "spider");
  d.transition("maskOff");
  run(220);
  assert.equal(d.persona, "peter");
  const direct = new Director();
  direct.caseStudy = true;
  direct.resize(390, 844, 16, []);
  direct.transition("loaderEnd");
  assert.equal(direct.persona, "spider");
});

test("persona survives rapid case navigation and reduced-motion transitions", () => {
  const d = new Director();
  d.resize(1440, 900, 16, []);
  d.transition("loaderEnd");
  d.transition("maskUp");
  d.step(0.2);
  d.transition("enterCaseStudy");
  d.step(0.3);
  d.transition("leaveCaseStudy");
  for (let i = 0; i < 40; i++) d.step(0.05, true);
  assert.equal(d.caseStudy, false);
  assert.equal(d.persona, "spider");
});
