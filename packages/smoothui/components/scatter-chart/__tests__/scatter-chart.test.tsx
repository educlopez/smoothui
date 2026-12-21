import { render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Candlestick } from "../../candlestick-chart";
import { ChartGrid, ChartTooltip, ChartXAxis, ChartYAxis } from "../../chart";
import {
  days,
  hoverPlot,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import { SeriesBar } from "../../composed-chart";
import ScatterChart, {
  hasContinuousX,
  insetXDomain,
  normalizeScatterFamilyChildren,
  resolveScatterJitter,
  Scatter,
  scatterFamilyMessages,
  smallestXStep,
  useScatterFamilyMessages,
} from "../index";

const rows = [
  { cost: 12, hours: 4, revenue: 40 },
  { cost: 18, hours: 6, revenue: 55 },
  { cost: 18, hours: 6, revenue: 52 },
  { cost: 25, hours: 9, revenue: -10 },
  { cost: 30, hours: 12, revenue: null },
];

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("scatter helpers", () => {
  it("resolves jitter settings", () => {
    expect(resolveScatterJitter(undefined)).toBeNull();
    expect(resolveScatterJitter(false)).toBeNull();
    expect(resolveScatterJitter(true)).toEqual({ seed: 1, x: 0.35, y: 0 });
    expect(resolveScatterJitter(3)).toEqual({ seed: 1, x: 1, y: 0 });
    expect(resolveScatterJitter({ seed: 7, x: -1, y: 4 })).toEqual({
      seed: 7,
      x: 0,
      y: 4,
    });
    expect(resolveScatterJitter({})).toEqual({ seed: 1, x: 0, y: 0 });
  });

  it("finds the step and pads continuous x domains", () => {
    expect(smallestXStep(rows, "cost")).toBe(5);
    expect(smallestXStep([{ x: 1 }], "x")).toBeNull();
    expect(smallestXStep([{ x: "a" }, { x: "b" }], "x")).toBeNull();
    expect(insetXDomain(rows, "cost", 0.5)).toEqual([9.5, 32.5]);
    expect(insetXDomain(rows, "cost", 0)).toBeUndefined();
    const dated = days(3).map((date) => ({ date }));
    const domain = insetXDomain(dated, "date", 0.5);
    expect(domain?.[0]).toBeInstanceOf(Date);
    expect(
      smallestXStep([{ d: new Date(Number.NaN) }, { d: new Date(0) }], "d"),
    ).toBeNull();
    expect(hasContinuousX(rows, "cost")).toBe(true);
    expect(hasContinuousX([{ x: null }, { x: "a" }], "x")).toBe(false);
  });
});

describe("scatter family", () => {
  it("fills in candlestick keys and series colours", () => {
    const [candle, scatter, bar, plain] = normalizeScatterFamilyChildren(
      <>
        <Candlestick />
        <Scatter dataKey="a" fill="chart-2" />
        <SeriesBar dataKey="b" fill="chart-3" />
        <Scatter color="chart-4" dataKey="c" />
      </>,
      { candleName: "Cierre" },
    );
    expect(candle.props).toMatchObject({
      closeKey: "close",
      dataKey: "close",
      highKey: "high",
      lowKey: "low",
      name: "Cierre",
      openKey: "open",
    });
    expect((scatter.props as { color?: string }).color).toBe("chart-2");
    expect((bar.props as { color?: string }).color).toBe("chart-3");
    expect((plain.props as { color?: string }).color).toBe("chart-4");
    const [custom] = normalizeScatterFamilyChildren(
      <Candlestick closeKey="c" name="Price" />,
    );
    expect(custom.props).toMatchObject({ dataKey: "c", name: "Price" });
  });

  it("merges message overrides", () => {
    const { result } = renderHook(() =>
      useScatterFamilyMessages({ profit: "Ganancia" }),
    );
    expect(result.current.profit).toBe("Ganancia");
    expect(result.current.loss).toBe("Loss");
    expect(scatterFamilyMessages.liveLatest("3")).toBe("Latest value: 3");
    expect(scatterFamilyMessages.sparklinePoint(1, 4, "9")).toBe(
      "Point 1 of 4: 9",
    );
  });
});

describe("ScatterChart", () => {
  it("draws one point per defined row and series", () => {
    const { container } = render(
      <ScatterChart
        aria-label="Revenue against cost"
        data={rows}
        xDataKey="cost"
      >
        <ChartGrid />
        <Scatter dataKey="revenue" name="Revenue" />
        <Scatter dataKey="hours" fill="chart-3" name="Hours" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartTooltip />
      </ScatterChart>,
    );
    expect(
      container.querySelector('[data-chart="scatter-chart"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll('[data-slot="chart-scatter"] circle').length,
    ).toBeGreaterThanOrEqual(9);
    expect(
      screen.getByRole("group", { name: "Revenue against cost" }),
    ).toBeInTheDocument();
  });

  it("announces points by keyboard and pointer", () => {
    const { container } = render(
      <ScatterChart
        data={rows}
        formatXLabel={(v) => `$${String(v)}`}
        xDataKey="cost"
      >
        <Scatter dataKey="revenue" name="Revenue" />
      </ScatterChart>,
    );
    pressKey(container, "Home");
    expect(liveRegionText(container)).toBe("$12: Revenue 40");
    pressKey(container, "End");
    expect(liveRegionText(container)).toBe("$30: Revenue –");
    pressKey(container, "ArrowLeft");
    expect(liveRegionText(container)).toBe("$25: Revenue −10");
    hoverPlot(container, 0);
    expect(liveRegionText(container)).toContain("$12");
  });

  it("jitters overlapping points and draws every look option", () => {
    const { container } = render(
      <ScatterChart
        data={rows}
        hoveredIndex={1}
        jitter={{ seed: 3, x: 0.5, y: 4 }}
        xDataKey="cost"
      >
        <Scatter
          dataKey="revenue"
          inactiveMode="blur"
          radius={6}
          stroke="foreground"
          strokeWidth={1}
          yGradient
        />
        <Scatter
          dataKey="hours"
          fadeOnHover={false}
          fill="url(#dots)"
          showActiveHighlight={false}
          yGradient={{ from: "chart-1", to: "chart-2" }}
        />
      </ScatterChart>,
    );
    const offsets = [
      ...container.querySelectorAll('[data-slot="chart-scatter"] > g'),
    ].map((g) => g.getAttribute("transform"));
    // Rows 1 and 2 share cost 18; jitter moves them apart.
    expect(offsets[1]).not.toBe(offsets[2]);
    const active = container.querySelector('[data-mark="point"][data-active]');
    expect(active).toBeTruthy();
    expect(
      container.querySelector('[data-mark="point"]:not([data-active])'),
    ).toHaveStyle({ filter: "blur(2px)" });
  });

  it("jitters a label axis with a number", () => {
    const { container } = render(
      <ScatterChart
        data={[
          { team: "A", v: 1 },
          { team: "B", v: 2 },
        ]}
        jitter={0.4}
        xDataKey="team"
      >
        <Scatter dataKey="v" />
      </ScatterChart>,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ScatterChart
        aria-label="Cost"
        data={rows}
        summary="Linear"
        xDataKey="cost"
      >
        <Scatter dataKey="revenue" />
        <ChartXAxis />
        <ChartYAxis />
      </ScatterChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
