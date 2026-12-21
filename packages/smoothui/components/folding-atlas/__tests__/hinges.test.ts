import { expect, it } from "vitest";
import { atlasHinges } from "../hinges";

it("keeps the neighboring edges coincident in x and depth throughout the fold", () => {
  for (let frame = 0; frame <= 32; frame++) {
    const leaves = atlasHinges(frame / 32);
    for (let i = 0; i < leaves.length - 1; i++) {
      const current = leaves[i];
      const next = leaves[i + 1];
      const radians = (current.degrees * Math.PI) / 180;
      expect(current.x + Math.cos(radians) / 4).toBeCloseTo(next.x, 10);
      expect(current.z - Math.sin(radians) / 4).toBeCloseTo(next.z, 10);
    }
  }
  expect(atlasHinges(1).map(({ x, z }) => [x, z])).toEqual([
    [0, 0],
    [0.25, 0],
    [0.5, 0],
    [0.75, 0],
  ]);
});
