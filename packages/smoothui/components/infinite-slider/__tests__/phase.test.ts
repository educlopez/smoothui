import { expect, it } from "vitest";
import { advanceBelt } from "../phase";

it("reverses velocity smoothly without resetting belt phase and wraps within one repeated span", () => {
  const turn = advanceBelt(-320, -65, 65, 16, 500);
  expect(turn.position).toBeLessThan(-320);
  expect(turn.velocity).toBeGreaterThan(-65);
  expect(turn.velocity).toBeLessThan(0);
  const wrapped = advanceBelt(-499, -65, -65, 32, 500);
  expect(wrapped.position).toBeCloseTo(-1.08, 3);
  expect(advanceBelt(-24, -45, 50, 0, 500).position).toBe(-24);
});
