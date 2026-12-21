import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ChartDitherPatternDefault, {
  bayerThresholds,
  ChartDitherPattern,
  ditherFill,
  ditherPath,
  ditherPatternGeometry,
} from "../index";

const renderInSvg = (ui: React.ReactNode) =>
  render(
    <svg aria-hidden="true">
      <defs>{ui}</defs>
    </svg>,
  );

describe("bayerThresholds", () => {
  it("builds a 4x4 matrix with every rank once, in (0, 1)", () => {
    const m = bayerThresholds(4);
    expect(m).toHaveLength(16);
    const ranks = m.map((v) => v * 16 - 0.5).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(m.slice(0, 4).map((v) => v * 16 - 0.5)).toEqual([0, 8, 2, 10]);
  });

  it("builds an 8x8 matrix by default and caches it", () => {
    const m = bayerThresholds();
    expect(m).toHaveLength(64);
    expect(Math.min(...m)).toBeGreaterThan(0);
    expect(Math.max(...m)).toBeLessThan(1);
    expect(bayerThresholds(8)).toBe(m);
  });
});

describe("ditherPath", () => {
  it("lights every cell at full density and none at zero", () => {
    const full = ditherPath({
      density: () => 1,
      height: 12,
      width: 12,
    });
    expect(full.cells).toBe(16);
    expect(full.d.startsWith("M0 0h3v3h-3z")).toBe(true);
    const empty = ditherPath({ density: () => 0, height: 12, width: 12 });
    expect(empty).toEqual({ cells: 0, d: "" });
  });

  it("lights about half the cells at half density", () => {
    const { cells } = ditherPath({
      cell: 1,
      density: () => 0.5,
      height: 8,
      width: 8,
    });
    expect(cells).toBe(32);
  });

  it("treats non-finite and out of range densities as bounds", () => {
    expect(
      ditherPath({ density: () => Number.NaN, height: 6, width: 6 }).cells,
    ).toBe(0);
    expect(ditherPath({ density: () => 5, height: 6, width: 6 }).cells).toBe(4);
    expect(ditherPath({ density: () => -1, height: 6, width: 6 }).cells).toBe(
      0,
    );
  });

  it("applies offset, gap, gamma, matrix and clamps a tiny cell", () => {
    const { d } = ditherPath({
      cell: 4,
      density: () => 1,
      gap: 1,
      height: 4,
      width: 4,
      x: 10,
      y: 5,
    });
    expect(d).toBe("M10 5h3v3h-3z");
    const thinned = ditherPath({
      cell: 1,
      density: () => 0.5,
      gamma: 2,
      height: 4,
      matrix: 4,
      width: 4,
    });
    expect(thinned.cells).toBe(4);
    // A cell below 1 is clamped to 1, a gap larger than the cell keeps half a pixel.
    expect(
      ditherPath({ cell: 0, density: () => 1, gap: 5, height: 1, width: 1 }).d,
    ).toBe("M0 0h0.5v0.5h-0.5z");
    expect(ditherPath({ density: () => 1, height: -5, width: -5 }).cells).toBe(
      0,
    );
  });
});

describe("ditherFill", () => {
  it("returns path props in a chart role", () => {
    const props = ditherFill({
      color: "chart-2",
      density: () => 1,
      height: 6,
      width: 6,
    });
    expect(props["data-cells"]).toBe(4);
    expect(props.fill).toContain("chart-2");
    const byIndex = ditherFill({
      density: () => 1,
      height: 3,
      index: 2,
      width: 3,
    });
    expect(byIndex.fill).toContain("chart-3");
  });
});

describe("ditherPatternGeometry", () => {
  const frame = { height: 100, width: 200 };

  it("tiles a flat tone", () => {
    const g = ditherPatternGeometry({ kind: "flat" }, frame);
    expect(g).toMatchObject({ height: 24, width: 24, x: 0, y: 0 });
    expect(g.density(5, 5)).toBe(0.5);
    expect(
      ditherPatternGeometry({ from: 0.2, kind: "flat" }, frame).density(0, 0),
    ).toBe(0.2);
  });

  it("ramps linear patterns in each direction", () => {
    const down = ditherPatternGeometry({}, frame);
    expect(down).toMatchObject({ height: 100, width: 24 });
    expect(down.density(0, 0)).toBe(1);
    expect(down.density(0, 100)).toBe(0);
    expect(down.density(0, 500)).toBe(0);

    const up = ditherPatternGeometry({ direction: "up" }, frame);
    expect(up.density(0, 0)).toBe(0);
    expect(up.density(0, 100)).toBe(1);

    const right = ditherPatternGeometry(
      { cell: 2, direction: "right", matrix: 4 },
      frame,
    );
    expect(right).toMatchObject({ height: 8, width: 200 });
    expect(right.density(0, 0)).toBe(1);
    expect(right.density(100, 0)).toBe(0.5);

    const left = ditherPatternGeometry(
      { direction: "left", from: 0, to: 1 },
      frame,
    );
    expect(left.density(0, 0)).toBe(1);
    expect(left.density(200, 0)).toBe(0);
  });

  it("keeps a linear frame at least one pixel", () => {
    expect(ditherPatternGeometry({}, { height: 0, width: 0 }).height).toBe(1);
  });

  it("ramps radially from the inner radius", () => {
    const g = ditherPatternGeometry(
      { center: [50, 50], innerRadius: 10, kind: "radial", radius: 50 },
      frame,
    );
    expect(g).toMatchObject({ height: 100, width: 100, x: 0, y: 0 });
    expect(g.density(50, 50)).toBe(0);
    expect(g.density(60, 50)).toBe(0);
    expect(g.density(80, 50)).toBeCloseTo(0.5);
    expect(g.density(100, 50)).toBe(1);
    expect(g.density(0, 0)).toBe(0);
  });

  it("defaults the radius to half the shorter side", () => {
    const g = ditherPatternGeometry({ kind: "radial" }, frame);
    expect(g.width).toBe(100);
    expect(g.x).toBe(-50);
  });

  it("ramps angularly clockwise from 12 o'clock and stops past the span", () => {
    const g = ditherPatternGeometry(
      { kind: "angular", radius: 10, span: Math.PI },
      frame,
    );
    // 12 o'clock, 3 o'clock, 9 o'clock (past the half-turn span).
    expect(g.density(0, -5)).toBe(0);
    expect(g.density(5, 0)).toBeCloseTo(0.5);
    expect(g.density(-5, 0)).toBe(0);
    expect(g.density(50, 50)).toBe(0);

    const shifted = ditherPatternGeometry(
      { kind: "angular", radius: 10, startAngle: Math.PI / 2 },
      frame,
    );
    expect(shifted.density(5, 0)).toBe(0);
    expect(shifted.density(0, 5)).toBeCloseTo(0.25);
  });
});

describe("ChartDitherPattern", () => {
  it("renders one pattern in the default role", () => {
    const { container } = renderInSvg(<ChartDitherPattern id="dither" />);
    const patterns = container.querySelectorAll(
      "[data-slot='chart-dither-pattern']",
    );
    expect(patterns).toHaveLength(1);
    const [pattern] = patterns;
    expect(pattern).toHaveAttribute("id", "dither");
    expect(pattern).toHaveAttribute("height", "150");
    expect(pattern).toHaveAttribute("width", "24");
    expect(Number(pattern.getAttribute("data-cells"))).toBeGreaterThan(0);
    expect(pattern.querySelector("path")?.getAttribute("fill")).toContain(
      "chart-1",
    );
  });

  it("renders one pattern per role with suffixed ids", () => {
    const { container } = renderInSvg(
      <ChartDitherPattern
        colors={["chart-2", "chart-4"]}
        id="series"
        kind="radial"
        radius={20}
      />,
    );
    const patterns = container.querySelectorAll("pattern");
    expect([...patterns].map((p) => p.id)).toEqual(["series-0", "series-1"]);
    expect(patterns[0]).toHaveAttribute("x", "-20");
    expect(patterns[0].querySelector("path")).toHaveAttribute(
      "transform",
      "translate(20,20)",
    );
    expect(patterns[1].querySelector("path")?.getAttribute("fill")).toContain(
      "chart-4",
    );
  });

  it("falls back to the single color when colors is empty", () => {
    const { container } = renderInSvg(
      <ChartDitherPatternDefault
        color="chart-5"
        colors={[]}
        direction="right"
        height={40}
        id="solo"
        width={80}
      />,
    );
    const patterns = container.querySelectorAll("pattern");
    expect(patterns).toHaveLength(1);
    expect(patterns[0]).toHaveAttribute("id", "solo");
    expect(patterns[0]).toHaveAttribute("width", "80");
  });
});
