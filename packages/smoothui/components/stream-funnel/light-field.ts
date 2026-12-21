const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (n: number) => n * n * (3 - 2 * n);

export type Ink = readonly [number, number, number];

export function readFunnelInk(
  ctx: CanvasRenderingContext2D,
  color: string,
): Ink {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function paintFunnel(
  pixels: ImageData,
  values: readonly number[],
  from: Ink,
  hot: Ink,
  pearl: Ink,
  seconds: number,
  wave: number,
  focus: number | undefined,
) {
  const { data, height, width } = pixels;
  const initial = Math.max(1, values[0] ?? 1);
  const segments = Math.max(1, values.length - 1);
  for (let x = 0; x < width; x++) {
    const u = clamp((x / width - 0.027) / 0.946);
    const stage = u * segments;
    const k = Math.min(segments - 1, Math.floor(stage));
    const a = clamp(stage - k);
    const amount = Math.max(
      0,
      mix(values[k] ?? initial, values[k + 1] ?? initial, smooth(a)),
    );
    const half = Math.max(2, (amount / initial) ** 1.16 * height * 0.391);
    const chroma = smooth(u);
    const red = mix(from[0], hot[0], chroma);
    const green = mix(from[1], hot[1], chroma);
    const blue = mix(from[2], hot[2], chroma);
    const front = Math.exp(-(((u - wave) * 9.4) ** 2));
    const sweepTail = Math.exp(-(((u - wave + 0.12) * 5.2) ** 2));
    const tick = Math.exp(-(((stage - Math.round(stage)) * 29) ** 2));
    const selected =
      focus === undefined ? 0 : Math.exp(-(((stage - focus) * 5.6) ** 2));
    const cut = clamp(x / 4) * clamp((width - x - 1) / 4);
    for (let y = 0; y < height; y++) {
      const v = (y + 0.21 - height / 2) / half;
      const edge = Math.abs(v);
      const n = Math.sin(v * 14 + u * 11 - seconds * 2.8);
      const curl = Math.cos(v * 9 - u * 18 + seconds * 2.05);
      const filament = 0.33 + 0.67 * (0.5 + 0.5 * n * curl) ** 2;
      const core = Math.exp(-v * v * 3);
      const fall = clamp((1.06 - edge) * 8);
      const halo = Math.exp(-((edge - 0.83) ** 2) * 13);
      const bayer = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const beam = front * (0.38 + 0.79 * core) + 0.28 * sweepTail;
      const density =
        cut *
        (fall *
          (0.1 + filament * 0.37 + beam * 0.41 + tick * 0.16 + selected * 0.2) +
          halo * (0.04 + front * 0.15));
      const coverage = Math.floor(clamp(density) * 5 + bayer) / 5;
      const highlight = clamp(
        (0.71 * beam + tick * 0.19 + selected * 0.23) *
          (0.63 + filament * 0.37),
      );
      const i = (y * width + x) * 4;
      data[i] = mix(red, pearl[0], highlight);
      data[i + 1] = mix(green, pearl[1], highlight);
      data[i + 2] = mix(blue, pearl[2], highlight);
      data[i + 3] = 255 * coverage;
    }
  }
}
