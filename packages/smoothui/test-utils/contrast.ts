const OKLCH = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/;

export const linearRgb = (value: string): [number, number, number] => {
  if (value === "#fff") {
    return [1, 1, 1];
  }
  const match = value.match(OKLCH);
  if (!match) {
    throw new Error(`unsupported colour ${value}`);
  }
  const [lightness, chroma, hue] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const r = clamp(
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
  );
  const g = clamp(
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
  );
  const bl = clamp(
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  );
  return [r, g, bl];
};

export const luminance = ([r, g, b]: number[]) =>
  0.2126 * r + 0.7152 * g + 0.0722 * b;
export const linearLuminance = (value: string) => luminance(linearRgb(value));

export const contrast = (a: number, b: number): number => {
  const [light, dark] = a > b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
};
