import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Bar, BarTick, BarWhisker, BarXAxis, BarYAxis } from "../../bar-chart";
import { ChartTooltip } from "../../chart";
import {
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import { boxPlotData, boxPlotStats } from "../box-plot-data";
import BoxPlotChart, { useBoxPlotTooltipRows } from "../index";

const rows = [
  { name: "API", values: [12, 14, 15, 15, 16, 18, 19, 21, 60] },
  { name: "Web", values: [30, 32, 35, 36, 38, 40, 41] },
  { name: "Jobs", values: [] },
];

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("boxPlotStats", () => {
  it("computes quartiles, whiskers and outliers", () => {
    const stats = boxPlotStats([12, 14, 15, 15, 16, 18, 19, 21, 60]);
    expect(stats).toMatchObject({
      boxCount: 9,
      boxMax: 21,
      boxMedian: 16,
      boxMin: 12,
      boxOutliers: [60],
      boxQ1: 15,
      boxQ3: 19,
    });
    expect(stats.boxMean).toBeCloseTo(190 / 9);
  });

  it("runs whiskers to the extremes with minmax and skips bad samples", () => {
    const stats = boxPlotStats(
      [1, "2", "x", null, "", undefined, 100],
      "minmax",
    );
    expect(stats.boxCount).toBe(3);
    expect(stats.boxMin).toBe(1);
    expect(stats.boxMax).toBe(100);
    expect(stats.boxOutliers).toEqual([]);
    expect(boxPlotStats([]).boxCount).toBe(0);
    expect(Number.isNaN(boxPlotStats([]).boxMedian)).toBe(true);
  });

  it("adds the fields to each row from a custom key", () => {
    const out = boxPlotData([{ s: [1, 2, 3], tag: "a" }, { s: "nope" }], {
      valuesKey: "s",
      whisker: 0,
    });
    expect(out[0]).toMatchObject({ boxMedian: 2, tag: "a" });
    expect(out[1].boxCount).toBe(0);
  });
});

describe("BoxPlotChart", () => {
  function Rows() {
    const rowsFor = useBoxPlotTooltipRows("chart-2", { boxMedian: "P50" });
    return <ChartTooltip rows={rowsFor} />;
  }

  it("draws a box, whiskers, a median tick and outliers per group", () => {
    const { container } = render(
      <BoxPlotChart aria-label="Latency by service" data={rows}>
        <BarXAxis />
        <BarYAxis />
        <Rows />
      </BoxPlotChart>,
    );
    expect(
      container.querySelector('[data-chart="box-plot-chart"]'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[data-mark="bar"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-mark="tick"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-mark="outlier"]')).toHaveLength(1);
    pressKey(container, "Home");
    expect(liveRegionText(container)).toBe(
      "API: Max 21, Q3 19, Median 16, Q1 15, Min 12",
    );
    expect(container.textContent).toContain("P50");
    pressKey(container, "End");
    expect(liveRegionText(container)).toBe(
      "Jobs: Max –, Q3 –, Median –, Q1 –, Min –",
    );
  });

  it("takes custom layers, whisker reach and messages", () => {
    const { container } = render(
      <BoxPlotChart
        data={rows}
        hoveredIndex={1}
        messages={{ boxMax: "Máx" }}
        orientation="horizontal"
        whisker="minmax"
      >
        <BarWhisker highKey="boxMax" lowKey="boxMin" />
        <Bar baseKey="boxQ1" dataKey="boxQ3" pattern="dots" />
        <BarTick valueKey="boxMedian" />
        <BarXAxis />
        <BarYAxis />
      </BoxPlotChart>,
    );
    expect(liveRegionText(container)).toMatch(/^Web: Máx 41/);
  });

  it("passes the dither, fill and colour to the default boxes", () => {
    const { container } = render(
      <BoxPlotChart color="chart-3" data={rows} dither />,
    );
    expect(
      container.querySelectorAll('[data-slot="chart-bar-dither"]').length,
    ).toBe(2);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <BoxPlotChart aria-label="Latency" data={rows} summary="API is fastest">
        <BarXAxis />
        <BarYAxis />
      </BoxPlotChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
    expect(screen.getByRole("group", { name: "Latency" })).toBeInTheDocument();
  });
});
