import { makeIllustration } from "./illustration/rig";
import type { Character } from "./illustration/model";
import { clamp, Motion, poseFor, still, wristFraction, type MascotState } from "./poses";
import { Director, CASE_STUDY_ROUTE, type EventName } from "./Director";
import { LoaderSequence, loaderSize } from "./LoaderSequence";
import { WebRenderer } from "./web";

type Options = {
  loader: HTMLElement | null;
  load: () => { progress: number; complete: boolean };
  onProgress: (n: number) => void;
  onLoaderDone: () => void;
};
let running: ReturnType<typeof createSystem> | undefined;
export function startMascotSystem(options: Options) {
  return (running ??= createSystem(options));
}
function createSystem(options: Options) {
  const container = options.loader || document.body;
  const wrapper = document.createElement("div"),
    bubble = document.createElement("div");
  wrapper.className = "mascot-root";
  bubble.className = "mascot-bubble";
  for (const node of [wrapper, bubble]) {
    node.setAttribute("aria-hidden", "true");
    node.hidden = true;
  }
  const label = document.createTextNode("");
  bubble.append(label);
  let loading = !!options.loader,
    finished = false,
    character: Character = loading ? "spider" : "peter";
  const rigs = {
    peter: makeIllustration("peter", false),
    spider: makeIllustration("spider", false),
  };
  let rig = rigs[character],
    motion = new Motion();
  wrapper.append(rig.svg);
  container.append(wrapper, bubble);
  const web = new WebRenderer(container),
    loader = new LoaderSequence(),
    scene = new Director();
  const events = new AbortController(),
    signal = events.signal,
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0,
    height = 0,
    size = { width: 0, height: 0 },
    last = 0,
    raf = 0,
    clock = Math.random() * 2,
    age = 0;
  let state: MascotState = "hero",
    look = 0,
    prevProgress = -1,
    pointer: number | null = null,
    grabX = 0,
    grabY = 0;
  web.svg.style.visibility = "hidden";
  const onHome = () => !location.hash.startsWith(CASE_STUDY_ROUTE);
  const chip = document.createElement("button"),
    shadow = document.createElement("div");
  chip.className = "mascot-chip";
  chip.type = "button";
  const chipText = document.createTextNode("Mask up");
  chip.append(chipText);
  chip.hidden = true;
  shadow.className = "mascot-shadow";
  shadow.setAttribute("aria-hidden", "true");
  shadow.hidden = true;
  document.body.append(chip, shadow);
  let timer = 0,
    touching = false,
    downX = 0,
    downY = 0,
    downAt = 0,
    velocityX = 0,
    velocityY = 0,
    px = 0,
    py = 0,
    pt = 0,
    hover = false;
  function dismiss() {
    window.clearTimeout(timer);
    chip.classList.remove("is-visible");
  }
  function show() {
    if (loading || scene.busy || scene.caseStudy) return;
    dismiss();
    chip.classList.add("is-visible");
    timer = window.setTimeout(dismiss, 3000);
    resume();
  }
  function transition(event: EventName) {
    dismiss();
    pointer = null;
    touching = false;
    scene.transition(event);
    resume();
  }
  chip.addEventListener("click", () => transition(character === "peter" ? "maskUp" : "maskOff"), {
    signal,
  });
  chip.addEventListener("pointerenter", show, { signal });
  chip.addEventListener("pointerleave", dismiss, { signal });
  wrapper.addEventListener(
    "pointerenter",
    (e) => {
      if (e.pointerType !== "touch") {
        hover = true;
        show();
      }
    },
    { signal },
  );
  wrapper.addEventListener(
    "pointerleave",
    () => {
      hover = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(dismiss, 180);
    },
    { signal },
  );
  let previousScroll = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      scene.scrollTilt = clamp((window.scrollY - previousScroll) * 0.08, -7, 7);
      previousScroll = window.scrollY;
    },
    { passive: true, signal },
  );
  let facing = 1,
    turn = 1,
    previousFacing = 1;
  function mount(c: Character) {
    character = c;
    rig = rigs[c];
    motion = new Motion();
    wrapper.replaceChildren(rig.svg);
    chipText.data = c === "peter" ? "Mask up" : "Mask off";
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const probe = document.createElement("div");
    probe.style.paddingBottom = "env(safe-area-inset-bottom)";
    document.body.append(probe);
    let inset = 16 + (parseFloat(getComputedStyle(probe).paddingBottom) || 0);
    probe.remove();
    const obstacles: DOMRect[] = [];
    for (const nav of document.querySelectorAll("nav,header")) {
      const rect = nav.getBoundingClientRect();
      obstacles.push(rect);
      if (rect.top > height * 0.65 && rect.top < height && rect.bottom > height - 30)
        inset = Math.max(inset, height - rect.top + 12);
    }
    scene.resize(width, height, inset, obstacles);
    size = loading
      ? loaderSize(width, height)
      : { width: scene.home.width, height: scene.home.height };
    wrapper.style.width = size.width + "px";
    wrapper.style.height = size.height + "px";
    resume();
  }
  function activateHome() {
    loading = false;
    scene.caseStudy = !onHome();
    scene.transition("loaderEnd");
    mount(scene.persona);
    document.body.append(wrapper, bubble, web.svg);
    wrapper.dataset.home = "";
    size = { width: scene.home.width, height: scene.home.height };
    wrapper.style.width = size.width + "px";
    wrapper.style.height = size.height + "px";
    resume();
  }
  resize();
  if (!loading) activateHome();
  window.addEventListener(
    "intro:done",
    () => {
      if (loading) activateHome();
    },
    { signal },
  );
  window.addEventListener("resize", resize, { passive: true, signal });
  window.addEventListener(
    "hashchange",
    () => {
      if (!loading) {
        if (scene.caseStudy === onHome())
          transition(onHome() ? "leaveCaseStudy" : "enterCaseStudy");
        resize();
        resume();
      }
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!loading) look = clamp((e.clientX - scene.x - size.width * 0.5) / 180, -1, 1);
    },
    { passive: true, signal },
  );
  wrapper.addEventListener(
    "pointerdown",
    (e) => {
      if (loading || scene.busy || e.button !== 0 || pointer !== null) return;
      pointer = e.pointerId;
      grabX = e.clientX - scene.x;
      grabY = e.clientY - scene.y;
      resume();
      wrapper.setPointerCapture(pointer);
      downX = px = e.clientX;
      downY = py = e.clientY;
      downAt = pt = performance.now();
      velocityX = velocityY = 0;
      touching = false;
      e.preventDefault();
    },
    { signal },
  );
  wrapper.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId === pointer) {
        if (!touching && Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) {
          touching = scene.pick();
          dismiss();
        }
        const now = performance.now(),
          delta = Math.max(0.016, (now - pt) / 1000);
        velocityX = (e.clientX - px) / delta;
        velocityY = (e.clientY - py) / delta;
        px = e.clientX;
        py = e.clientY;
        pt = now;
        if (touching) scene.drag(e.clientX - grabX, e.clientY - grabY);
        resume();
      }
    },
    { signal },
  );
  const release = (e: PointerEvent) => {
    if (pointer === e.pointerId) {
      pointer = null;
      if (touching) scene.release(velocityX, velocityY);
      else if (e.type === "pointerup" && performance.now() - downAt <= 250) show();
      touching = false;
      resume();
    }
  };
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    wrapper.addEventListener(event, release, { signal });
  function tick(now: number) {
    raf = 0;
    const elapsed = Math.max(0, (now - last) / 1000),
      dt = Math.min(0.05, elapsed);
    last = now;
    clock += dt;
    try {
      if (loading && finished) return;
      let x = 0,
        y = 0,
        tilt = 0,
        thread = 0,
        dust = 0,
        anchorX = 0,
        anchorY = 0,
        phase = 0,
        direction = 1,
        visible = true,
        message = "";
      let next: MascotState;
      if (loading) {
        const status = options.load();
        if (status.progress !== prevProgress) {
          options.onProgress(status.progress);
          prevProgress = status.progress;
        }
        const f = loader.step(
          elapsed,
          status.progress,
          status.complete,
          width,
          height,
          reduce.matches,
        );
        if (f.done) {
          finished = true;
          wrapper.hidden = bubble.hidden = true;
          web.svg.style.visibility = "hidden";
          options.onLoaderDone();
          // intro:done is emitted after the existing fade and restarts the home loop.
          return;
        }
        ({ x, y, tilt, dust, anchorX, visible, message } = f);
        next = f.state;
        thread = f.web;
        age = state === next ? age + dt : 0;
      } else {
        const f = scene.step(dt, reduce.matches);
        if (character !== scene.persona) mount(scene.persona);
        ({ x, y, dust, phase, direction, age } = f);
        next = f.state;
        thread = f.web;
        visible = f.visible;
        message = f.message;
        tilt = f.tilt;
        anchorX = f.ax;
        anchorY = f.ay;
        if (hover && next === "idle") next = "curious";
        if (scene.caseStudy && next === "wall") look = clamp(look, -1, 1);
        if (next === "greet" && visible) message = "Hey! Welcome to my portfolio.";
      }
      chip.hidden = loading || scene.caseStudy || scene.busy || !visible;
      chip.style.left = clamp(x - 20, 8, width - 90) + "px";
      chip.style.top = Math.max(4, y - 34) + "px";
      shadow.hidden =
        !visible ||
        ["exit", "descend", "hang", "wall", "drop", "drag", "swing", "wave", "clock"].includes(
          next,
        );
      shadow.style.transform =
        "translate(" +
        (x + size.width * 0.22) +
        "px," +
        (loading ? height - 17 : scene.home.floor + size.height - 3) +
        "px)";
      shadow.style.width = size.width * 0.58 + "px";
      state = next;
      wrapper.hidden = !visible;
      bubble.hidden = !message;
      if (visible) {
        const walking = state === "enter" || state === "walk" || state === "return";
        if (walking && !reduce.matches)
          y += size.height * (character === "peter" ? (1218 - 1140) / 1140 : (1034 - 970) / 922);
        const target = reduce.matches
          ? still()
          : poseFor(
              character,
              state,
              age,
              phase,
              loading
                ? direction
                : direction *
                    (character === "peter"
                      ? x + size.width / 2 < width / 2
                        ? -1
                        : 1
                      : x + size.width / 2 >= width / 2
                        ? -1
                        : 1),
              !loading && direction > 0 ? -look : look,
              clock,
            );
        const frame = motion.next(target, dt, walking, reduce.matches);

        const wantsMirror =
          character === "peter" ? x + size.width / 2 < width / 2 : x + size.width / 2 >= width / 2;
        const want = wantsMirror ? -1 : 1;
        if (want !== facing) {
          previousFacing = turn < 0.5 ? previousFacing : facing;
          facing = want;
          turn = 0;
        }
        turn = reduce.matches ? 1 : Math.min(1, turn + dt / 0.28);
        const sign = turn < 0.5 ? previousFacing : facing;
        if (turn < 1)
          frame.angles.head = clamp(
            (frame.angles.head || 0) + (facing - previousFacing) * Math.sin(Math.PI * turn) * 2,
            -14,
            14,
          );
        rig.front(0.5 * (1 - Math.abs(2 * turn - 1)) ** 3);
        rig.render(frame, state, age, reduce.matches ? 1 : dt);
        const scale = sign * (1 - 0.18 * Math.sin(Math.PI * turn));
        const mirror = sign < 0;
        rig.svg.style.transform = "";
        wrapper.style.transform =
          "translate3d(" +
          x.toFixed(2) +
          "px," +
          y.toFixed(2) +
          "px,0) rotate(" +
          tilt.toFixed(2) +
          "deg) translateX(" +
          (((1 - scale) * size.width) / 2).toFixed(2) +
          "px) scaleX(" +
          scale.toFixed(3) +
          ")";
        const wrist = wristFraction(character, frame),
          a = (tilt * Math.PI) / 180;
        wrist.x = 0.5 + (wrist.x - 0.5) * scale;
        const wx = x + wrist.x * size.width * Math.cos(a) - wrist.y * size.height * Math.sin(a);
        const wy = y + wrist.x * size.width * Math.sin(a) + wrist.y * size.height * Math.cos(a);
        const effects = !reduce.matches && (thread > 0 || dust > 0 || frame.pulse > 0);
        web.svg.style.visibility = effects ? "visible" : "hidden";
        if (effects)
          web.render(
            loading && state !== "exit" ? anchorX : wx,
            loading && state !== "exit" ? 0 : wy,
            loading ? (state === "exit" ? anchorX : wx) : anchorX,
            loading ? (state === "exit" ? 0 : wy) : anchorY,
            thread,
            x + size.width / 2,
            loading ? height - 16 : scene.home.floor + scene.home.height - 3,
            dust,
            frame.pulse,
          );
        if (message) {
          if (label.data !== message) label.data = message;
          bubble.style.left = clamp(x + 5, 12, Math.max(12, width - 217)) + "px";
          bubble.style.top = Math.max(12, y - 40) + "px";
        }
      } else web.svg.style.visibility = "hidden";
    } catch (error) {
      console.error("Portfolio mascot", error);
      wrapper.hidden = bubble.hidden = true;
      web.svg.style.visibility = "hidden";
      if (loading && !finished) {
        finished = true;
        options.onLoaderDone();
      }
      return;
    }
    if (!document.hidden && (loading || !reduce.matches || wrapper.hidden || scene.busy))
      raf = requestAnimationFrame(tick);
  }
  function resume() {
    if (!raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  reduce.addEventListener("change", resume, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else resume();
    },
    { signal },
  );
  window.addEventListener("intro:done", resume, { signal });
  resume();
  return {
    get state() {
      return state;
    },
    destroy() {
      events.abort();
      cancelAnimationFrame(raf);
      wrapper.remove();
      bubble.remove();
      web.destroy();
      dismiss();
      chip.remove();
      shadow.remove();
      running = undefined;
    },
  };
}
