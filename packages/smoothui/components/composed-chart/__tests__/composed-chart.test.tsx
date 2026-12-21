import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Candlestick } from "../../candlestick-chart";
import {
  ChartGrid,
  ChartLegend,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "../../chart";
import {
  days,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import { ProfitLossLine } from "../../profit-loss-line";
import ComposedChart, { Area, Line, Scatter, SeriesBar } from "../index";

const DATES = days(8);
const rows = DATES.map((date, i) => ({
  close: 104 + i,
  conversion: 2 + (i % 3) * 0.5,
  date,
  high: 110 + i,
  low: 95 + i,
  margin: i % 2 === 0 ? 12 - i : -4 - i,
  open: 100 + i,
  orders: 120 + i * 10,
  refunds: i === 2 ? null : 10 + i,
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("ComposedChart", () => {
  it("draws bars, a line, an area and points on one axis", () => {
    const { container } = render(
      <ComposedChart aria-label="Orders and conversion" data={rows}>
        <ChartGrid />
        <SeriesBar dataKey="orders" name="Orders" />
        <SeriesBar dataKey="refunds" name="Refunds" />
        <Line dataKey="conversion" name="Conversion" yAxisId="right" />
        <Area dataKey="refunds" name="Refund area" />
        <Scatter dataKey="orders" name="Order points" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartYAxis orientation="right" yAxisId="right" />
        <ChartTooltip />
        <ChartLegend />
      </ComposedChart>,
    );
    expect(
      container.querySelector('[data-chart="composed-chart"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll(
        '[data-slot="chart-series-bar"] [data-mark="bar"]',
      ),
    ).toHaveLength(15);
    expect(container.querySelector('[data-mark="line"]')).toBeTruthy();
    expect(
      screen.getByRole("group", { name: "Orders and conversion" }),
    ).toBeInTheDocument();
    pressKey(container, "Home");
    expect(liveRegionText(container)).toContain("Orders 120");
    expect(liveRegionText(container)).toContain("Conversion 2");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toContain("Refunds –");
  });

  it("stacks bars with a gap and sizes them", () => {
    const { container } = render(
      <ComposedChart
        barGap={2}
        data={rows}
        hoveredIndex={1}
        maxBarSize={12}
        stackGap={2}
        stacked
      >
        <SeriesBar dataKey="orders" fill="url(#p)" radius={3} />
        <SeriesBar color="chart-3" dataKey="refunds" fadedOpacity={0.2} />
      </ComposedChart>,
    );
    expect(container.querySelectorAll('[data-mark="bar"]').length).toBe(15);
    expect(liveRegionText(container)).toContain("orders 130");
  });

  it("keeps a label axis inset and fixes the bar size", () => {
    const labelled = rows.map((r, i) => ({ ...r, label: `W${i + 1}` }));
    const { container } = render(
      <ComposedChart barSize={8} data={labelled} xDataKey="label">
        <SeriesBar dataKey="orders" />
        <Line dataKey="conversion" />
      </ComposedChart>,
    );
    const bar = container.querySelector('[data-mark="bar"]');
    expect(bar).toBeTruthy();
  });

  it("mixes candles and a profit/loss line with price messages", () => {
    const { container } = render(
      <ComposedChart
        barEdgeInset={false}
        data={rows}
        hoveredIndex={0}
        messages={{ close: "Cierre" }}
      >
        <Candlestick />
        <ProfitLossLine dataKey="margin" name="Margin" />
      </ComposedChart>,
    );
    expect(liveRegionText(container)).toContain("Cierre 104");
    expect(liveRegionText(container)).toContain("Margin 12");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ComposedChart aria-label="Orders" data={rows} summary="Orders grow">
        <SeriesBar dataKey="orders" />
        <Line dataKey="conversion" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartLegend />
      </ComposedChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
