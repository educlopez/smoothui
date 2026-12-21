import { expect, it } from "vitest";
import { edgeLens } from "../index";

it("keeps the middle flat and ramps up quadratically on the sides", () => {
  expect(edgeLens(0.55).scale).toBe(1);
  expect(edgeLens(0.775).turn).toBeCloseTo(-8);
  expect(edgeLens(-0.775).scale).toBeCloseTo(1.05);
});

it("mirrors the rotation and caps the optics beyond the viewport", () => {
  expect(edgeLens(-2)).toEqual({ level: 4, scale: 1.2, turn: 32 });
  expect(edgeLens(1)).toEqual({ level: 4, scale: 1.2, turn: -32 });
});
