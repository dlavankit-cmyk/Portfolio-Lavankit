import { makeIllustration } from "./illustration/rig";
import type { Character } from "./illustration/model";
import { clamp, Motion, poseFor, still, wristFraction, type MascotState } from "./poses";
import { HomeMascot } from "./HomeMascot";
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
  let rig = makeIllustration(character, false),
    motion = new Motion();
  wrapper.append(rig.svg);
  container.append(wrapper, bubble);
  const web = new WebRenderer(container),
    loader = new LoaderSequence(),
    home = new HomeMascot();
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
  const onHome = () => !location.hash.startsWith("#/work/");
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const probe = document.createElement("div");
    probe.style.paddingBottom = "env(safe-area-inset-bottom)";
    document.body.append(probe);
    let inset = 16 + (parseFloat(getComputedStyle(probe).paddingBottom) || 0);
    probe.remove();
    for (const nav of document.querySelectorAll("nav,header")) {
      const rect = nav.getBoundingClientRect();
      if (rect.top > height * 0.65 && rect.top < height && rect.bottom > height - 30)
        inset = Math.max(inset, height - rect.top + 12);
    }
    home.resize(width, height, inset);
    size = loading ? loaderSize(width, height) : { width: home.width, height: home.height };
    wrapper.style.width = size.width + "px";
    wrapper.style.height = size.height + "px";
    resume();
  }
  function activateHome() {
    character = "peter";
    loading = false;
    rig = makeIllustration(character, false);
    motion = new Motion();
    wrapper.replaceChildren(rig.svg);
    document.body.append(wrapper, bubble, web.svg);
    wrapper.dataset.home = "";
    resize();
    if (onHome()) home.activate();
  }
  if (loading) resize();
  else {
    wrapper.dataset.home = "";
    resize();
    if (onHome()) home.activate();
  }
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
        if (onHome()) {
          resize();
          home.activate();
        }
        resume();
      }
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!loading) look = clamp((e.clientX - home.x - size.width * 0.5) / 180, -1, 1);
    },
    { passive: true, signal },
  );
  wrapper.addEventListener(
    "pointerdown",
    (e) => {
      if (loading || e.button !== 0 || pointer !== null) return;
      pointer = e.pointerId;
      grabX = e.clientX - home.x;
      grabY = e.clientY - home.y;
      resume();
      wrapper.setPointerCapture(pointer);
      home.pick(home.x, home.y);
      e.preventDefault();
    },
    { signal },
  );
  wrapper.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId === pointer) {
        home.drag(e.clientX - grabX, e.clientY - grabY, width, height);
        resume();
      }
    },
    { signal },
  );
  const release = (e: PointerEvent) => {
    if (pointer === e.pointerId) {
      pointer = null;
      home.release();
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
        const f = home.step(dt, reduce.matches);
        ({ x, y, dust, phase, direction, age } = f);
        next = f.state;
        thread = f.web;
        visible = f.visible && onHome();
        if (next === "greet" && visible) message = "Hey! Welcome to my portfolio.";
      }
      state = next;
      wrapper.hidden = !visible;
      bubble.hidden = !message;
      if (visible) {
        const walking = state === "enter" || state === "walk" || state === "return";
        const target = reduce.matches
          ? still()
          : poseFor(
              character,
              state,
              age,
              phase,
              loading ? direction : -1,
              !loading && direction > 0 ? -look : look,
              clock,
            );
        const frame = motion.next(target, dt, walking, reduce.matches);
        rig.render(frame, state);
        const mirror = !loading && direction > 0;
        rig.svg.style.transform = mirror ? "scaleX(-1)" : "";

        wrapper.style.transform =
          "translate3d(" +
          x.toFixed(2) +
          "px," +
          y.toFixed(2) +
          "px,0) rotate(" +
          tilt.toFixed(2) +
          "deg)";
        const wrist = wristFraction(character, frame),
          a = (tilt * Math.PI) / 180;
        if (mirror) wrist.x = 1 - wrist.x;
        const wx = x + wrist.x * size.width * Math.cos(a) - wrist.y * size.height * Math.sin(a);
        const wy = y + wrist.x * size.width * Math.sin(a) + wrist.y * size.height * Math.cos(a);
        const effects = !reduce.matches && (thread > 0 || dust > 0 || frame.pulse > 0);
        web.svg.style.visibility = effects ? "visible" : "hidden";
        if (effects)
          web.render(
            loading && state !== "exit" ? anchorX : wx,
            loading && state !== "exit" ? 0 : wy,
            loading ? (state === "exit" ? anchorX : wx) : wx + 12,
            loading ? (state === "exit" ? 0 : wy) : height - 4,
            thread,
            x + size.width / 2,
            loading ? height - 16 : home.floor + home.height - 3,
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
    if (!document.hidden && (loading || (onHome() && (!reduce.matches || wrapper.hidden))))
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
      running = undefined;
    },
  };
}
