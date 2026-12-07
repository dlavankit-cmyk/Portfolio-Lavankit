export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const smoothStep = (value: number) => {
  const u = clamp(value);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

const images = {
  light: "/images/transition-band-light.v1.png",
  glow: "/images/transition-band-glow.v1.png",
};

/** Precomputed with the original formulas; no startup canvas generation. */
export function getTransitionBandImages() { return images; }
export function getIntroTransitionMask() { return "/images/intro-transition-mask.v1.png"; }
