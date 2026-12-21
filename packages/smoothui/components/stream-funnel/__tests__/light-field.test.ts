import { expect, it } from "vitest";
import { paintFunnel } from "../light-field";

type FunnelFilmFrame = ImageData;

function filmSample({
  counts,
  time,
  wave,
}: {
  counts: number[];
  time: number;
  wave: number;
}) {
  const result = {
    colorSpace: "srgb",
    data: new Uint8ClampedArray(220 * 65 * 4),
    height: 65,
    width: 220,
  } satisfies ImageData;
  paintFunnel(
    result,
    counts,
    [235, 50, 110],
    [230, 180, 52],
    [252, 248, 232],
    time,
    wave,
    undefined,
  );
  return result;
}

it("quantizes the volume and transports a band of light between stages", () => {
  const cue = { counts: [3200, 2500, 1950, 1500], time: 0.6 };
  const entry = filmSample({ ...cue, wave: 0.21 });
  const exit = filmSample({ ...cue, wave: 0.7 });
  const centroid = (frame: FunnelFilmFrame) => {
    let count = 0;
    let weighted = 0;
    for (let i = 3; i < frame.data.length; i += 4) {
      if (frame.data[i] >= 175) {
        count += 1;
        weighted += Math.floor(i / 4) % frame.width;
      }
    }
    return weighted / count;
  };
  const values = new Set<number>();
  for (let i = 3; i < entry.data.length; i += 4) {
    values.add(entry.data[i]);
  }
  expect([...values].sort((a, b) => a - b)).toEqual([
    0, 51, 102, 153, 204, 255,
  ]);
  expect(centroid(exit) - centroid(entry)).toBeGreaterThan(30);
});
