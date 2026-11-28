import type { Rgb } from "./types";

const HEX = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;

/** `#rrggbb` to the 0..1 channels a shader uniform takes. */
export function hexToRgb(hex: string): Rgb {
  const match = HEX.exec(hex);
  if (!match) {
    return [0, 0, 0];
  }
  return [1, 2, 3].map(
    (index) => Number.parseInt(match[index] ?? "0", 16) / 255
  ) as Rgb;
}

/**
 * Moves `current` toward `target` at a rate that does not depend on the
 * frame rate, so the light glides the same at 60 and 120 Hz.
 */
export function approach(
  current: number,
  target: number,
  deltaSeconds: number,
  rate: number
): number {
  return target + (current - target) * Math.exp(-rate * deltaSeconds);
}

/** Eases each color in `current` toward `target`, in place. */
export function easeColors(
  current: Rgb[],
  target: readonly Rgb[],
  deltaSeconds: number,
  rate: number
): void {
  for (const [stop, color] of current.entries()) {
    const goal = target[stop];
    if (!goal) {
      continue;
    }
    for (let channel = 0; channel < 3; channel += 1) {
      color[channel] = approach(
        color[channel] ?? 0,
        goal[channel] ?? 0,
        deltaSeconds,
        rate
      );
    }
  }
}

/** The next tile for an arrow key, wrapping at both ends. */
export function stepIndex(index: number, by: number, count: number): number {
  if (count <= 0) {
    return 0;
  }
  return (((index + by) % count) + count) % count;
}
