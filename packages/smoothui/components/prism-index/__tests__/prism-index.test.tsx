import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PrismIndex from "../index";
import { refractionVector, trackLens } from "../optics";

afterEach(() => vi.restoreAllMocks());

it("keeps the centre fixed and bends adjacent lines harder near the bevel", () => {
  expect(refractionVector(0, 0).y).toBeCloseTo(0);
  expect(refractionVector(0, 0.84).y).toBeLessThan(-0.33);
  expect(refractionVector(0, -0.84).y).toBeCloseTo(
    -refractionVector(0, 0.84).y,
  );
  expect(refractionVector(0.25, 0).x).toBeLessThan(0);
});

it("keeps the sampled text in order and never folds it over near the edge", () => {
  const samples = Array.from({ length: 33 }, (_, index) => {
    const y = index / 16 - 1;
    return y * 17 + ((30 * 110) / 255) * refractionVector(1, y).y;
  });
  expect(samples.every((value, i) => i === 0 || value > samples[i - 1])).toBe(
    true,
  );
});

it("travels through the gap and interpolates widths before settling to a row", () => {
  const rows = [
    { key: "button", width: 70, x: -5, y: 16 },
    { key: "glass", width: 110, x: -5, y: 48 },
  ];
  expect(trackLens(rows, 31)).toMatchObject({ key: "button", y: 31 });
  expect(trackLens(rows, 32)).toMatchObject({ width: 90, y: 32 });
  expect(trackLens(rows, 33)).toMatchObject({ key: "glass", y: 33 });
  expect(trackLens(rows, 33, true)).toEqual(rows[1]);
});

it("keeps real links and actions accessible without duplicating their names", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const onSelect = vi.fn();
  render(
    <PrismIndex
      aria-label="Documentation"
      current="guides"
      items={[
        { href: "/docs/guides", label: "Guides", value: "guides" },
        { label: "Examples", value: "examples" },
      ]}
      onSelect={onSelect}
      restingLens
    />,
  );
  expect(
    screen.getByRole("navigation", { name: "Documentation" }),
  ).toBeDefined();
  const link = screen.getByRole("link", { name: "Guides" });
  expect(link.getAttribute("href")).toBe("/docs/guides");
  expect(link.getAttribute("aria-current")).toBe("page");
  expect(screen.getAllByRole("list")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Examples" }));
  expect(onSelect).toHaveBeenCalledWith("examples");
});
