import { expect, it } from "vitest";
import { railOffset, railPose } from "../rail";

it("moves one slot across both directions of the wrap", () => {
  expect(railOffset(0, 4, 5, true)).toBe(1);
  expect(railOffset(4, 0, 5, true)).toBe(-1);
  expect(railOffset(0, 4.65, 5, true)).toBeCloseTo(0.35);
  expect(railOffset(0, 4.65, 5, false)).toBeCloseTo(-4.65);
});

it("rotates both covers continuously in opposite directions and hides the wrap seam", () => {
  const before = railPose(-0.4, 220, 180, 45, 0.15);
  const after = railPose(0.4, 220, 180, 45, 0.15);
  expect(before.angle).toBe(-after.angle);
  expect(before.x).toBe(-after.x);
  expect(before.z).toBe(after.z);
  expect(railPose(2.5, 220, 180, 45, 0.15).opacity).toBe(0);
});
