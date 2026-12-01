/** Quiet, synthesized feedback for direct mascot interactions. Speech remains silent. */
type GameSound = "catch" | "hide" | "party";

let context: AudioContext | null = null;
let dragBytes: Promise<ArrayBuffer | null> | null = null;
let dragBuffer: AudioBuffer | null = null;
let decodingDrag: Promise<AudioBuffer | null> | null = null;
let dragSource: AudioBufferSourceNode | null = null;
let dragGain: GainNode | null = null;
let dragGeneration = 0;
function loadDragBytes() {
  return dragBytes ??= fetch("/audio/ghost-drag.mp3")
    .then(response => response.ok ? response.arrayBuffer() : null).catch(() => null);
}
function loadDragBuffer(ctx: AudioContext) {
  return decodingDrag ??= loadDragBytes().then(bytes => bytes ? ctx.decodeAudioData(bytes.slice(0)) : null)
    .then(buffer => (dragBuffer = buffer)).catch(() => null);
}
let noiseBuffer: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Constructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructor) return null;
  context ??= new Constructor();
  if (context.state !== "running" && context.state !== "closed") void context.resume().catch(() => {});
  return context;
}

export function preloadMascotDragSound() {
  void loadDragBytes();
}

export function prepareMascotAudio() {
  const ctx = audio();
  if (!ctx) return;
  void loadDragBuffer(ctx);
  // Unlock this context inside a real tap/key event, including iOS Safari.
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  source.connect(ctx.destination);
  source.start();
}

function note(ctx: AudioContext, frequency: number, start: number, duration: number, volume: number, wave: OscillatorType = "sine") {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function shortNoise(ctx: AudioContext, start: number, duration: number, volume: number, low: number, high: number) {
  noiseBuffer ??= (() => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.35), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    return buffer;
  })();
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noiseBuffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(low, start);
  filter.frequency.exponentialRampToValueAtTime(high, start + duration);
  filter.Q.setValueAtTime(0.7, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

export function startMascotDragSound() {
  stopMascotDragSound();
  const ctx = audio();
  if (!ctx) return;
  const generation = dragGeneration;
  const start = (buffer: AudioBuffer | null) => {
    if (!buffer || generation !== dragGeneration) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0.5;
    source.connect(gain);
    gain.connect(ctx.destination);
    dragSource = source;
    dragGain = gain;
    source.start();
  };
  if (dragBuffer) start(dragBuffer);
  else void loadDragBuffer(ctx).then(start);
}

export function stopMascotDragSound() {
  dragGeneration++;
  try { dragSource?.stop(); } catch { /* already stopped */ }
  dragSource?.disconnect();
  dragGain?.disconnect();
  dragSource = null;
  dragGain = null;
}

export function playMascotSound(kind: "accessory" | "throw" | "wall" | "bounce" | "poke" | "catch-start" | "hide-start" | "party-start" | "game-win" | "game-end") {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  switch (kind) {
    case "accessory":
      note(ctx, 740, now, 0.11, 0.035, "triangle");
      note(ctx, 1046, now + 0.055, 0.13, 0.027, "sine");
      break;
    case "throw":
      shortNoise(ctx, now, 0.24, 0.022, 380, 1250);
      break;
    case "wall":
      note(ctx, 115, now, 0.13, 0.035, "sine");
      shortNoise(ctx, now, 0.09, 0.018, 900, 260);
      break;
    case "bounce":
      note(ctx, 260, now, 0.075, 0.018, "triangle");
      break;
    case "poke":
      note(ctx, 520, now, 0.08, 0.022, "triangle");
      break;
    case "catch-start":
      note(ctx, 440, now, 0.12, 0.028);
      note(ctx, 660, now + 0.09, 0.15, 0.026);
      break;
    case "hide-start":
      note(ctx, 660, now, 0.1, 0.024);
      note(ctx, 494, now + 0.1, 0.18, 0.022);
      break;
    case "party-start":
      note(ctx, 523, now, 0.1, 0.025);
      note(ctx, 659, now + 0.075, 0.1, 0.025);
      note(ctx, 784, now + 0.15, 0.18, 0.025);
      break;
    case "game-win":
      note(ctx, 660, now, 0.12, 0.032);
      note(ctx, 880, now + 0.1, 0.14, 0.032);
      note(ctx, 1175, now + 0.2, 0.22, 0.03);
      break;
    case "game-end":
      note(ctx, 440, now, 0.12, 0.022);
      note(ctx, 330, now + 0.12, 0.18, 0.018);
      break;
  }
}

export function mascotGameSound(game: GameSound, ended = false, won = false) {
  if (!ended) {
    playMascotSound(game === "catch" ? "catch-start" : game === "hide" ? "hide-start" : "party-start");
  } else {
    playMascotSound(won ? "game-win" : "game-end");
  }
}
