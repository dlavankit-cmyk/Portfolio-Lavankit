const IMAGE_WIDTH = 512;
const IMAGE_HEIGHT = 512;
const EDGE_START = 0.2;
const EDGE_CURVE = 0.2;
const BAND_DEPTH = 0.5;

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const smoothStep = (value: number) => {
  const u = clamp(value);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

function buildImage(alphaOfU: (u: number) => number, rgb: number[]) {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(IMAGE_WIDTH, IMAGE_HEIGHT);
  for (let y = 0; y < IMAGE_HEIGHT; y++) {
    const t = y / (IMAGE_HEIGHT - 1);
    for (let x = 0; x < IMAGE_WIDTH; x++) {
      const xn = (2 * x) / (IMAGE_WIDTH - 1) - 1;
      const edge = EDGE_START - EDGE_CURVE * xn * xn;
      const u = (t - edge) / BAND_DEPTH;
      const offset = (y * IMAGE_WIDTH + x) * 4;
      image.data[offset] = rgb[0];
      image.data[offset + 1] = rgb[1];
      image.data[offset + 2] = rgb[2];
      image.data[offset + 3] = Math.round(255 * clamp(alphaOfU(u)));
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

let images: { light: string; glow: string } | undefined;

/** Exact masked wave and glow textures used by both intro and footer transitions. */
export function getTransitionBandImages() {
  return (images ??= {
    light: buildImage(smoothStep, [0, 0, 0]),
    glow: buildImage((u) => 0.62 * Math.pow(Math.sin(Math.PI * clamp(u)), 1.2), [52, 80, 43]),
  });
}

let introMask: string | undefined;
/** Opaque above the bowl, transparent below: reveals the live page underneath. */
export function getIntroTransitionMask() {
  if (introMask !== undefined) return introMask;
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT * 4;
  const context = canvas.getContext("2d");
  if (!context) return (introMask = "");
  const image = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const xn = (2 * x) / (IMAGE_WIDTH - 1) - 1;
      const edge = EDGE_START - EDGE_CURVE * xn * xn;
      const t = (y - IMAGE_HEIGHT * 2) / (IMAGE_HEIGHT - 1);
      image.data[(y * canvas.width + x) * 4 + 3] =
        Math.round(255 * (1 - smoothStep((t - edge) / BAND_DEPTH)));
    }
  }
  context.putImageData(image, 0, 0);
  return (introMask = canvas.toDataURL("image/png"));
}
