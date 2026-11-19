import { useEffect, useRef, useState, type CSSProperties } from "react";
import { makeIllustration, drawings } from "./illustration/rig";
import { readReference, type Reference } from "./illustration/reference";
import type { Character } from "./illustration/model";
import { STATES, poseFor, type MascotState } from "./poses";
import { badge } from "./illustration/badge";
import "./illustration/lab.css";

type Controls = {
  zoom: number;
  dark: boolean;
  bones: boolean;
  joints: boolean;
  overlay: boolean;
  opacity: number;
  state: MascotState;
  time: number;
};
function CharacterStudy({ character, controls }: { character: Character; controls: Controls }) {
  const [source, setSource] = useState<Reference>();
  const [error, setError] = useState("");
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef<ReturnType<typeof makeIllustration> | null>(null);
  const drawing = drawings[character];
  const [x, y, w, h] = drawing.view;
  const scale = (220 * controls.zoom) / h;
  const title = character === "peter" ? "Peter Parker" : "Spider-Man";
  useEffect(() => {
    const rig = makeIllustration(character);
    live.current = rig;
    holder.current!.replaceChildren(rig.svg);
    return () => rig.svg.remove();
  }, [character]);
  useEffect(() => {
    const svg = holder.current!.firstElementChild!;
    svg.setAttribute("data-bones", String(controls.bones));
    svg.setAttribute("data-joints", String(controls.joints));
  }, [controls.bones, controls.joints]);
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source],
  );
  useEffect(() => {
    live.current?.render(
      poseFor(character, controls.state, controls.time, controls.time * 0.9, 1, 0, controls.time),
      controls.state,
      controls.time,
    );
  }, [character, controls.time, controls.state]);
  const pending = useRef(0);
  useEffect(
    () => () => {
      pending.current++;
    },
    [],
  );
  async function load(file?: File) {
    if (!file) return;
    const version = ++pending.current;
    try {
      const result = await readReference(file, character === "spider");
      if (version !== pending.current) {
        URL.revokeObjectURL(result.url);
        return;
      }
      setSource(result);
      setError("");
    } catch {
      if (version === pending.current) setError("This file could not be decoded as an image.");
    }
  }
  const box = { width: w * scale, height: h * scale };
  const referenceImage = source && (
    <img
      src={source.url}
      alt={title + " original reference"}
      style={{
        width: drawing.reference[0] * scale,
        height: drawing.reference[1] * scale,
        left: -x * scale,
        top: -y * scale,
      }}
    />
  );
  const palette = Object.fromEntries(
    Object.entries(source?.colors || {}).map(([name, value]) => ["--suit-" + name, value]),
  ) as CSSProperties;
  return (
    <section className="ink-panel">
      <header>
        <h2>{title}</h2>
        <label>
          Reference{" "}
          <input
            aria-label={title + " reference file"}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void load(e.target.files?.[0])}
          />
        </label>
      </header>
      {error && <p role="alert">{error}</p>}
      <div
        className="ink-study"
        data-motion={controls.state !== "hero"}
        data-theme={controls.dark ? "dark" : "light"}
        style={palette}
      >
        <div className="ink-crop" style={box}>
          <div ref={holder} style={box} />
          {controls.overlay && <div style={{ opacity: controls.opacity }}>{referenceImage}</div>}
        </div>
        {source && (
          <div className="ink-crop" style={box}>
            {referenceImage}
          </div>
        )}
      </div>
      {source?.colors && (
        <p>
          Sampled suit colors ·{" "}
          {Object.entries(source.colors)
            .map(([name, color]) => name + " " + color)
            .join(" · ")}
        </p>
      )}
    </section>
  );
}
export default function MascotLab() {
  const [c, set] = useState<Controls>({
    zoom: 1,
    dark: false,
    bones: false,
    joints: false,
    overlay: false,
    opacity: 0.5,
    state: "hero",
    time: 0,
  });
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let raf = 0,
      last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      set((c) => ({ ...c, time: (c.time + dt) % 10 }));
      raf = requestAnimationFrame(tick);
    };
    const visibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [playing]);
  const update = <K extends keyof Controls>(key: K, value: Controls[K]) =>
    set((previous) => ({ ...previous, [key]: value }));
  return (
    <main className="ink-lab">
      <h1>Mascot lab</h1>
      <p>Load each reference to compare it beside the drawing or align it over the silhouette.</p>
      <div className="ink-toolbar">
        <label>
          Pose{" "}
          <select
            value={c.state}
            onChange={(e) =>
              set((prev) => ({ ...prev, state: e.target.value as MascotState, time: 0 }))
            }
          >
            {STATES.map((state) => (
              <option key={state}>{state}</option>
            ))}
          </select>
        </label>
        <button onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
        <label>
          Time{" "}
          <input
            type="range"
            min="0"
            max="10"
            step=".01"
            value={c.time}
            onChange={(e) => {
              setPlaying(false);
              update("time", +e.target.value);
            }}
          />
        </label>
        <label>
          Scale{" "}
          <select value={c.zoom} onChange={(e) => update("zoom", +e.target.value)}>
            {[1, 2, 4].map((z) => (
              <option value={z} key={z}>
                {z}×
              </option>
            ))}
          </select>
        </label>
        {(["dark", "bones", "joints", "overlay"] as const).map((key, i) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={c[key]}
              onChange={(e) => update(key, e.target.checked)}
            />
            {["Dark theme", "Skeleton", "Joints", "Reference overlay"][i]}
          </label>
        ))}
        <label>
          Opacity{" "}
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={c.opacity}
            onChange={(e) => update("opacity", +e.target.value)}
          />
        </label>
      </div>
      <div className="ink-panels">
        {(["peter", "spider"] as const).map((character) => (
          <CharacterStudy key={character} character={character} controls={c} />
        ))}
      </div>
      <p>
        <a href="/mascot-lab/static-poses.png">Open the 4× static renders in both themes</a>
      </p>
      <details>
        <summary>Hand sheet and expression grid</summary>
        {["hands", "expressions"].map((name) => (
          <figure key={name}>
            <figcaption>{name}</figcaption>
            <img
              loading="lazy"
              alt={name + " for Peter and Spider-Man"}
              src={"/mascot-lab/" + name + ".png"}
            />
          </figure>
        ))}
        <p>
          Peter in both themes ·{" "}
          {[1, 2, 4].map((n) => (
            <a key={n} href={"/mascot-lab/peter-" + n + "x.png"}>
              {n}×　
            </a>
          ))}
        </p>
      </details>
      <details>
        <summary>Animation frame strips</summary>
        <ul>
          {[
            "loader",
            "walk",
            "sit",
            "drag",
            "drop",
            "foot-roll",
            "hair",
            "turn",
            "bag-tuck",
            "mask-up",
            "mask-off",
            "random-webs",
            "lens-flight",
            "case-entry",
            "case-exit",
          ].map((scene) => (
            <li key={scene}>
              {scene} · <a href={"/mascot-lab/frames/" + scene + "-390.png"}>390 × 844</a> ·{" "}
              <a href={"/mascot-lab/frames/" + scene + "-1440.png"}>1440 × 900</a>
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Inspect chest emblem at 600 px</summary>
        <div style={{ overflow: "auto" }}>
          <svg
            width="600"
            height="720"
            viewBox="0 0 100 120"
            role="img"
            aria-label="Spider chest emblem"
            style={{ minWidth: 600, background: "#fff" }}
            dangerouslySetInnerHTML={{ __html: badge("study-badge") }}
          />
        </div>
      </details>
    </main>
  );
}
