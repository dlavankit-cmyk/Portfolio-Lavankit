export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const smoothStep = (value: number) => {
  const u = clamp(value);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

// Generated from the original alpha curves at the original pixel dimensions.
// Serving the same textures avoids creating and encoding four canvas frames
// on the critical rendering path.
const images = {
  light: `${import.meta.env.BASE_URL}fx/band-light-v1.png`,
  glow: `${import.meta.env.BASE_URL}fx/band-glow-v1.png`,
};
export const getTransitionBandImages = () => images;
export const getIntroTransitionMask = () => `${import.meta.env.BASE_URL}fx/wipe-mask-v1.png`;
