type SoundKind = "hover" | "click" | "theme-dark" | "theme-light";

let audioContext: AudioContext | null = null;
let lastHoverAt = 0;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioContextConstructor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  audioContext ??= new AudioContextConstructor();
  if (audioContext.state === "suspended") void audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  endFrequency = frequency,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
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

export function playInteractionSound(kind: SoundKind) {
  const context = getAudioContext();
  if (!context) return;
  const now = context.currentTime;

  if (kind === "hover") {
    if (performance.now() - lastHoverAt < 100) return;
    lastHoverAt = performance.now();
    tone(context, 720, now, 0.035, 0.008, 650);
    return;
  }

  if (kind === "click") {
    tone(context, 520, now, 0.055, 0.012, 430);
    return;
  }

  const ascending = kind === "theme-dark";
  const first = ascending ? 460 : 680;
  const second = ascending ? 680 : 460;
  tone(context, first, now, 0.075, 0.012);
  tone(context, second, now + 0.075, 0.09, 0.012);
}
