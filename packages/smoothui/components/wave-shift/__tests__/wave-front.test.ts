import { expect, it } from "vitest";
import { waveFront } from "../wave-front";

it("covers the entire scene at the endpoint in each direction and samples a curved front in transit", () => {
  const right = waveFront(1, "right", 87);
  expect(right.startsWith("polygon(0% 0%,100.00% 0%,")).toBe(true);
  expect(right.endsWith("100.00% 100%,0% 100%)")).toBe(true);
  expect(waveFront(1, "up", 2)).toContain("100% 0%");
  expect(waveFront(1, "center", 0)).toBe("circle(145.000% at 0% 0%)");
  expect(waveFront(0.5, "right", 18)).not.toBe(waveFront(0.5, "right", 82));
});
