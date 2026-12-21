import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  ChartGrid,
  ChartLegend,
  ChartTooltip,
  ChartWeekends,
} from "../../chart";
import {
  days,
  hoverPlot,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import {
  autoStagger,
  barDitherPath,
  barPath,
  capRadius,
  fitValueLabel,
  groupSlot,
  staggeredProgress,
} from "../bar-geometry";
import BarChart, {
  Bar,
  BarChartLoading,
  BarColumnTrack,
  BarDepthBack,
  BarDepthFront,
  BarDepthProvider,
  BarLollipop,
  BarPulse,
  BarSquares,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  squareColumn,
  toFiniteNumber,
} from "../index";

const rows = [
  { name: "Jan", profit: 40, returns: -12, sales: 120, target: 110 },
  {
    name: "Feb",
    profit: -15,
    returns: -8,
    sales: 90,
    target: 100,
    tone: "negative",
  },
  { name: "Mar", profit: 60, returns: -20, sales: 150, target: 140 },
  { name: "Apr", profit: 25, returns: null, sales: 130, target: 135 },
  { name: "May", profit: 70, returns: -5, sales: 170, target: 160 },
];

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("BarChart", () => {
  it("draws one bar per row and series", () => {
    const { container } = render(
      <BarChart aria-label="Sales by month" data={rows}>
        <ChartGrid />
        <Bar dataKey="sales" name="Sales" />
        <Bar dataKey="target" name="Target" />
        <BarXAxis />
        <BarYAxis />
        <ChartTooltip />
        <ChartLegend />
      </BarChart>,
    );
    expect(
      container.querySelector('[data-chart="bar-chart"]'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[data-mark="bar"]')).toHaveLength(10);
    expect(
      screen.getByRole("group", { name: "Sales by month" }),
    ).toBeInTheDocument();
    for (const month of ["Jan", "May"]) {
      expect(screen.getAllByText(month).length).toBeGreaterThan(0);
    }
  });

  it("moves between categories with the keyboard and the pointer", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <BarChart data={rows} onHoverChange={onHoverChange}>
        <Bar dataKey="sales" name="Sales" />
        <Bar dataKey="returns" name="Returns" />
      </BarChart>,
    );
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toBe("Jan: Sales 120, Returns −12");
    pressKey(container, "End");
    expect(liveRegionText(container)).toContain("May: Sales 170");
    pressKey(container, "ArrowLeft");
    expect(liveRegionText(container)).toContain("Returns –");
    hoverPlot(container, 0);
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
  });

  it("navigates horizontal bars with up and down", () => {
    const { container } = render(
      <BarChart data={rows} orientation="horizontal">
        <Bar dataKey="sales" name="Sales" showValue />
        <BarXAxis />
        <BarYAxis />
      </BarChart>,
    );
    pressKey(container, "ArrowDown");
    expect(liveRegionText(container)).toContain("Jan: Sales 120");
    pressKey(container, "ArrowDown");
    expect(liveRegionText(container)).toContain("Feb: Sales 90");
    pressKey(container, "ArrowUp");
    expect(liveRegionText(container)).toContain("Jan");
    hoverPlot(container, 0, 0);
    expect(container.querySelectorAll('[data-mark="bar"]')).toHaveLength(5);
  });

  it("stacks positive and negative values", () => {
    const { container } = render(
      <BarChart data={rows} hoveredIndex={1} stackGap={2} stacked>
        <Bar dataKey="profit" name="Profit" />
        <Bar dataKey="returns" name="Returns" />
        <BarYAxis />
      </BarChart>,
    );
    expect(liveRegionText(container)).toBe("Feb: Profit −15, Returns −8");
    expect(container.querySelectorAll('[data-mark="bar"]').length).toBe(9);
  });

  it("formats values as currency in a locale", () => {
    const { container } = render(
      <BarChart
        data={rows}
        hoveredIndex={0}
        locale="es-ES"
        valueFormat={{ currency: "EUR", style: "currency" }}
      >
        <Bar dataKey="sales" name="Ventas" />
        <BarYAxis />
      </BarChart>,
    );
    expect(liveRegionText(container)).toMatch(/Ventas 120,00\s€/);
  });

  it("draws bar options: dither, pattern, labels, caps and colours", () => {
    const { container } = render(
      <BarChart barWidth={20} data={rows} hoveredIndex={2}>
        <Bar
          colorKey="color"
          dataKey="sales"
          dither
          lineCap="round"
          showValue
          valueLabelPosition="center"
        />
        <Bar
          dataKey="target"
          dither={{ cell: 2, color: "chart-3", from: 0.2, to: 0.8 }}
          insideStroke="foreground"
          insideStrokeWidth={2}
          perspective
          showValue
          valueLabelFormatter={(v) => `${v}u`}
          valueLabelOrientation="vertical"
          valueLabelPosition="bottom"
        />
        <Bar
          colorKey="tone"
          dataKey="target"
          insideStrokeWidth={1}
          pattern="diagonal-up"
          showValue
          valueLabelPosition="top"
        />
        <Bar
          animationType="fade"
          dataKey="profit"
          fill="url(#x)"
          lineCap={4}
          minBarHeight={3}
        />
      </BarChart>,
    );
    expect(
      container.querySelectorAll('[data-slot="chart-bar-dither"]').length,
    ).toBeGreaterThan(0);
    expect(container.textContent).toContain("140u");
    expect(container.querySelectorAll("pattern").length).toBeGreaterThan(0);
  });

  it("draws lollipops, squares and column tracks", () => {
    const { container } = render(
      <BarChart data={rows} hoveredIndex={0} squareSnap={{ squareGap: 2 }}>
        <BarColumnTrack pattern="dots" />
        <BarColumnTrack squareFit />
        <BarSquares dataKey="sales" name="Sales" />
        <BarSquares
          dataKey="target"
          gradientStops={[
            { color: "chart-1", offset: 0 },
            { color: "chart-2", offset: 1 },
          ]}
          pattern="grid"
          squareFit
          useGradient
        />
        <BarLollipop
          dataKey="profit"
          name="Profit"
          showBaseline
          showHalo
          stemDasharray="2 2"
        />
        <BarLollipop
          dataKey="returns"
          dimRow={(_, i) => i === 1}
          fill="url(#x)"
        />
      </BarChart>,
    );
    expect(
      container.querySelectorAll('[data-slot="chart-bar-squares"]').length,
    ).toBe(2);
    expect(
      container.querySelectorAll('[data-slot="chart-bar-lollipop"]').length,
    ).toBe(2);
    expect(liveRegionText(container)).toContain("Profit 40");
  });

  it("draws whiskers, ticks and 3D depth with a pulse", () => {
    const withRange = rows.map((r) => ({
      ...r,
      high: r.sales + 20,
      low: r.sales - 30,
      outliers: [r.sales + 40],
    }));
    const { container } = render(
      <BarDepthProvider
        groundShadow={0.3}
        segmentsAccessor={(d) => [
          { color: "chart-1", value: Number(d.sales) / 2 },
          { color: "chart-2", value: Number(d.sales) / 2 },
        ]}
      >
        <BarChart data={withRange} hoveredIndex={2}>
          <BarDepthBack dataKey="sales" />
          <Bar dataKey="sales" name="Sales" />
          <BarDepthFront dataKey="sales" />
          <BarPulse activeIndex={2} dataKey="sales" />
          <BarPulse dataKey="sales" />
          <BarWhisker
            highKey="high"
            lowKey="low"
            outlierFill="currentColor"
            outliersKey="outliers"
            strokeDasharray="2 2"
          />
          <BarTick strokeDasharray="1 1" valueKey="target" width={0.6} />
        </BarChart>
      </BarDepthProvider>,
    );
    expect(
      container.querySelector('[data-slot="chart-bar-depth-front"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-slot="chart-bar-pulse"]'),
    ).toBeTruthy();
    expect(
      container.querySelectorAll('[data-mark="whisker"]').length,
    ).toBeGreaterThan(0);
  });

  it("shades weekend columns on a date band axis", () => {
    const dated = days(10).map((date, i) => ({ date, v: i + 1 }));
    const { container } = render(
      <BarChart data={dated} xDataKey="date">
        <ChartWeekends dateKey="date" />
        <Bar dataKey="v" />
        <BarXAxis maxLabels={{ base: 3 }} />
      </BarChart>,
    );
    expect(
      container.querySelectorAll('[data-mark="weekend"]').length,
    ).toBeGreaterThan(0);
  });

  it("shows the bar skeleton while loading", () => {
    const { container } = render(
      <BarChartLoading loadingLabel="Loading sales" />,
    );
    expect(container.querySelector('[data-status="loading"]')).toBeTruthy();
    expect(screen.getByRole("status")).toHaveTextContent("Loading sales");
  });

  it("plays the grow animation when motion is allowed", async () => {
    restore();
    restore = mockReducedMotion(false);
    vi.useFakeTimers();
    try {
      const { container } = render(
        <BarChart animationDuration={60} data={rows}>
          <Bar dataKey="sales" staggerDelay={0.01} />
          <BarSquares dataKey="target" />
          <BarLollipop dataKey="profit" />
        </BarChart>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      expect(
        container.querySelectorAll('[data-slot="chart-bar"] [data-mark="bar"]'),
      ).toHaveLength(5);
      fireEvent.keyDown(container.querySelector('[role="group"]') as Element, {
        key: "Home",
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      expect(liveRegionText(container)).toContain("Jan");
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <BarChart aria-label="Sales" data={rows} summary="Sales by month">
        <Bar dataKey="sales" />
        <BarXAxis />
        <BarYAxis />
        <ChartLegend />
      </BarChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("bar geometry", () => {
  it("rounds caps and draws paths for every value end", () => {
    expect(capRadius("butt", 10, 40)).toBe(0);
    expect(capRadius("round", 10, 40)).toBe(5);
    expect(capRadius(8, 10, 3)).toBe(3);
    for (const end of ["top", "bottom", "left", "right"] as const) {
      expect(barPath(0, 0, 10, 20, 4, end, 2)).toMatch(/^M.*A4,4/);
    }
    expect(barPath(0, 0, 10, 20, 0, "top")).not.toContain("A");
    expect(barPath(0, 0, 0, 20, 4, "top")).toBe("");
  });

  it("places groups, staggers and fits labels", () => {
    expect(groupSlot({ bandWidth: 30, count: 3, gap: 3, slot: 1 })).toEqual({
      offset: -4,
      thickness: 8,
    });
    expect(
      groupSlot({ bandWidth: 30, count: 1, fixedWidth: 12, gap: 3, slot: 4 }),
    ).toEqual({ offset: -6, thickness: 12 });
    expect(autoStagger(1, 0.4)).toBe(0);
    expect(autoStagger(3, 0.4)).toBe(0.06);
    expect(staggeredProgress(1, 0, 5, 0.4, 0.05)).toBe(1);
    expect(staggeredProgress(0.25, 0, 5, 0.4, 0.05)).toBeCloseTo(0.5);
    expect(staggeredProgress(0, 3, 5, 0.4, 0.05)).toBe(0);
    expect(fitValueLabel("1,000", 60, 30, "auto", "vertical")).toBe(
      "horizontal",
    );
    expect(fitValueLabel("1,000", 20, 60, "auto", "vertical")).toBe("vertical");
    expect(fitValueLabel("1,000", 10, 10, "auto", "vertical")).toBeNull();
    expect(fitValueLabel("1,000", 60, 30, "vertical", "horizontal")).toBe(
      "vertical",
    );
    expect(fitValueLabel("1,000", 10, 10, "horizontal", "vertical")).toBeNull();
    expect(toFiniteNumber("12")).toBe(12);
    expect(toFiniteNumber("x")).toBeNull();
    expect(toFiniteNumber(null)).toBeNull();
  });

  it("dithers a bar frame toward its value end", () => {
    const ramp = {
      cell: 3,
      from: 0,
      gamma: 1,
      gap: 0,
      matrix: 4 as const,
      relative: 0.5,
      to: 1,
    };
    for (const valueEnd of ["top", "bottom", "left", "right"] as const) {
      const d = barDitherPath(
        { height: 30, valueEnd, width: 12, x: 4, y: 4 },
        ramp,
        100,
      );
      expect(d).toMatch(/^M/);
    }
    expect(
      barDitherPath(
        { height: 0, valueEnd: "top", width: 5, x: 0, y: 0 },
        ramp,
        1,
      ),
    ).toBe("");
  });

  it("splits a column into square cells", () => {
    expect(squareColumn(30, 8, 2, false)).toEqual({ count: 3, step: 10 });
    expect(squareColumn(30, 8, 2, true)).toEqual({ count: 3, step: 11 });
    expect(squareColumn(0, 8, 2, true)).toEqual({ count: 0, step: 10 });
  });
});
