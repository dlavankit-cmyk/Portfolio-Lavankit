type SoundKind = "hover" | "click" | "theme-dark" | "theme-light";

let audioContext: AudioContext | null = null;
let lastHoverAt = 0;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioContextConstructor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  audioContext ??= new AudioContextConstructor();
  if (audioContext.state !== "running" && audioContext.state !== "closed") void audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  endFrequency = frequency,
  wave: OscillatorType = "sine",
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  if (endFrequency !== frequency)
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startAt + duration);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.015);
}

function mechanicalTick(context: AudioContext, startAt: number, duration: number, volume: number) {
  noiseBuffer ??= (() => {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.12), context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
    return buffer;
  })();

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseBuffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(3100, startAt);
  filter.Q.setValueAtTime(0.8, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start(startAt);
  source.stop(startAt + duration + 0.005);
}

export function playInteractionSound(kind: SoundKind) {
  const context = getAudioContext();
  if (!context) return;
  const now = context.currentTime;

  if (kind === "hover") {
    if (performance.now() - lastHoverAt < 100) return;
    lastHoverAt = performance.now();
    mechanicalTick(context, now, 0.022, 0.055);
    tone(context, 1150, now, 0.028, 0.035, 780, "triangle");
    return;
  }

  if (kind === "click") {
    mechanicalTick(context, now, 0.038, 0.095);
    tone(context, 210, now, 0.065, 0.075, 105, "triangle");
    tone(context, 145, now + 0.006, 0.055, 0.04, 82);
    return;
  }

  const ascending = kind === "theme-dark";
  const notes = ascending ? [330, 440, 587] : [587, 440, 330];
  notes.forEach((frequency, index) =>
    tone(context, frequency, now + index * 0.13, 0.34, 0.06, frequency * 1.015, "triangle"),
  );
  tone(context, ascending ? 185 : 370, now, 0.62, 0.045, ascending ? 370 : 185);
}

/** A short, original piano-like entrance cue with a long, soft release. */
export function playIntroPiano() {
  const context = getAudioContext();
  if (!context) return;
  const master = context.createGain();
  master.gain.setValueAtTime(0.72, context.currentTime);
  master.connect(context.destination);
  const notes = [1174.66, 880, 698.46, 587.33, 523.25];
  notes.forEach((frequency, index) => {
    const startAt = context.currentTime + index * 0.38;
    [
      { ratio: 1, volume: 0.12 },
      { ratio: 2, volume: 0.035 },
      { ratio: 3, volume: 0.009 },
    ].forEach(({ ratio, volume }) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency * ratio, startAt);
      envelope.gain.setValueAtTime(0.0001, startAt);
      envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.014);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 6.2);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(startAt);
      oscillator.stop(startAt + 6.25);
    });
  });
  window.setTimeout(() => master.disconnect(), 8200);
}

/** Called directly inside a tap/key gesture to unlock iOS Web Audio. */
export function prepareInteractionAudio() {
  const context = getAudioContext();
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1, 1, context.sampleRate);
  source.connect(context.destination);
  source.start();
}
