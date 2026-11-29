import { useState } from "react";
import { BotAvatar, botAvatarTypes, type BotAvatarProps } from "bot-avatars";
import { botConfig } from "./config";
import "./bot.css";

const choices: Record<string, readonly string[]> = {
  type: botAvatarTypes,
  face: ["eyes", "mouth"],
  state: ["default", "working", "sleeping"],
  shading: ["fabric", "plastic", "crisp", "smooth", "flat"],
  hat: ["none", "beret", "beanie", "party", "crown"],
  glasses: ["none", "round", "square", "shades"],
  theme: ["auto", "light", "dark"],
  jumpSquashEase: ["sharp", "pulse", "soft", "bouncy"],
  jumpGroundEase: ["sharp", "pulse", "soft", "bouncy"],
  jumpRiseEase: ["sharp", "pulse", "soft", "bouncy"],
};
const bounds: Record<string, [number, number]> = {
  brightness: [0.5, 1.5],
  saturation: [0.5, 2.5],
  seed: [0, 1],
  depth: [0.2, 2],
  roundness: [0, 1],
  lightFront: [0, 85],
  backSoftness: [0, 1],
  spread: [0.4, 2.5],
  furLength: [0.3, 2.5],
  furDensity: [0.3, 2],
  furFuzz: [0, 1],
  furClumps: [0, 1],
  furCurl: [0, 1],
  furGravity: [0, 1],
  turn: [0, 2],
  whirlSize: [0.6, 1.6],
  whirlWidth: [0.4, 2],
  whirlLength: [0.4, 1.6],
  whirlTilt: [0.5, 1.8],
};
const strengths = [
  "shadow",
  "highlight",
  "rim",
  "shine",
  "sheen",
  "jumpStretch",
  "jumpSquash",
  "whirl",
  "jumpSpin",
];
for (const key of strengths) bounds[key] = [0, 2];

export default function BotLab() {
  const [config, setConfig] = useState<BotAvatarProps>({ ...botConfig, size: 160 });
  const [dark, setDark] = useState(false);
  const [fixedPose, setFixedPose] = useState(false);
  const update = (key: string, value: unknown) => setConfig((old) => ({ ...old, [key]: value }));
  return (
    <main
      className="bot-lab"
      style={
        dark
          ? ({
              background: "#0a0a0a",
              color: "#f4f4f4",
              "--page": "#0a0a0a",
              "--box": "#202020",
              "--ink": "#f4f4f4",
              "--line": "#444",
            } as React.CSSProperties)
          : undefined
      }
    >
      <a href="/">Back to portfolio</a>
      <h1>Bot settings</h1>
      <p>
        Preview every appearance and animation setting. These controls affect this preview. Copy the
        configuration into src/bot/config.ts to update the portfolio bot.
      </p>
      <div className="bot-preview" data-theme={dark ? "dark" : "light"}>
        <BotAvatar {...config} />
      </div>
      <button onClick={() => setDark(!dark)}>Switch preview background</button>{" "}
      <button
        onClick={() => {
          setConfig({ ...botConfig, size: 160 });
          setFixedPose(false);
        }}
      >
        Reset settings
      </button>
      <div className="bot-controls">
        {Object.entries(botConfig)
          .filter(([key]) => key !== "pose")
          .map(([key, initial]) => {
            const value = config[key as keyof BotAvatarProps];
            const numeric = typeof initial === "number" || key === "backLight";
            const range = bounds[key];
            return (
              <label key={key}>
                {key}
                {choices[key] ? (
                  <select value={String(value)} onChange={(e) => update(key, e.target.value)}>
                    {choices[key].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : typeof initial === "boolean" ? (
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) => update(key, e.target.checked)}
                  />
                ) : (
                  <input
                    type={numeric ? "number" : "text"}
                    step={numeric ? "any" : undefined}
                    min={range?.[0]}
                    max={range?.[1]}
                    placeholder={value === undefined ? "Automatic" : undefined}
                    value={value === undefined ? "" : String(value)}
                    onChange={(e) => {
                      if (numeric) {
                        const n = e.target.value === "" ? undefined : Number(e.target.value);
                        if (
                          n !== undefined &&
                          (!Number.isFinite(n) || (range && (n < range[0] || n > range[1])))
                        )
                          return;
                        update(key, n);
                      } else update(key, e.target.value || undefined);
                    }}
                  />
                )}
              </label>
            );
          })}
        <label>
          Hold a fixed orientation
          <input
            type="checkbox"
            checked={fixedPose}
            onChange={(e) => {
              setFixedPose(e.target.checked);
              update("pose", e.target.checked ? { yaw: 0, pitch: 0, roll: 0 } : undefined);
            }}
          />
        </label>
        {fixedPose &&
          (["yaw", "pitch", "roll"] as const).map((axis) => (
            <label key={axis}>
              {axis} (radians)
              <input
                type="number"
                step=".1"
                value={config.pose?.[axis] ?? 0}
                onChange={(e) => update("pose", { ...config.pose, [axis]: Number(e.target.value) })}
              />
            </label>
          ))}
      </div>
      <p>
        Custom paths use SVG path data inside a 100 × 100 box centered at 50, 50. Fixed orientation
        overrides animated turns and pointer orientation. Fabric controls apply to fabric shading.
        Reduced-motion preferences can suppress animation.
      </p>
      <pre>{JSON.stringify(config, null, 2)}</pre>
      <p>
        <a href="https://libraries.dev/bots.html">Bot avatar documentation</a>
      </p>
    </main>
  );
}
