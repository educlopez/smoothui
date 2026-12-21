import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  ChartGrid,
  ChartTooltip,
  type ChartTooltipPoint,
  ChartXAxis,
  ChartYAxis,
} from "../../chart";
import {
  days,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import CandlestickChart, {
  Candlestick,
  useCandlestickTooltipRows,
} from "../index";

const DATES = days(6);
const rows = DATES.map((date, i) => ({
  close: i % 2 === 0 ? 104 + i : 96 + i,
  date,
  high: 110 + i,
  low: 90 + i,
  open: 100 + i,
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("CandlestickChart", () => {
  function Rows() {
    const rowsFor = useCandlestickTooltipRows({}, { high: "Máx" });
    return <ChartTooltip rows={rowsFor} />;
  }

  it("draws one candle per row, coloured by rise or fall", () => {
    const { container } = render(
      <CandlestickChart aria-label="ACME daily prices" data={rows}>
        <ChartGrid />
        <Candlestick />
        <ChartXAxis />
        <ChartYAxis />
        <Rows />
      </CandlestickChart>,
    );
    expect(
      container.querySelector('[data-chart="candlestick-chart"]'),
    ).toBeInTheDocument();
    const candles = container.querySelectorAll('[data-mark="candle"]');
    expect(candles).toHaveLength(6);
    expect(
      screen.getByRole("group", { name: "ACME daily prices" }),
    ).toBeInTheDocument();
    pressKey(container, "Home");
    expect(liveRegionText(container)).toContain("Close 104");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toContain("Close 97");
    expect(container.textContent).toContain("Máx");
  });

  it("takes custom keys, fills and patterns", () => {
    const priced = rows.map((r) => ({
      c: r.close,
      date: r.date,
      h: r.high,
      l: r.low,
      o: r.open,
    }));
    const { container } = render(
      <CandlestickChart
        data={priced}
        hoveredIndex={1}
        messages={{ close: "C" }}
      >
        <Candlestick
          bodyPatternNegative="dots"
          bodyPatternPositive="diagonal-up"
          candleWidth={6}
          closeKey="c"
          highKey="h"
          lowKey="l"
          negativeFill="chart-4"
          openKey="o"
          positiveFill="chart-2"
          wickWidth={2}
        />
        <Candlestick
          bodyFillNegative="url(#n)"
          bodyFillPositive="url(#p)"
          closeKey="c"
          highKey="h"
          lowKey="l"
          name="Alt"
          openKey="o"
          widthRatio={0.4}
        />
      </CandlestickChart>,
    );
    expect(container.querySelectorAll('[data-mark="candle"]')).toHaveLength(12);
    expect(container.querySelectorAll("pattern").length).toBeGreaterThan(0);
    expect(liveRegionText(container)).toContain("C 97");
  });

  it("reads tooltip rows for rises, falls and gaps", () => {
    const { result } = renderHook(() =>
      useCandlestickTooltipRows({ closeKey: "close" }),
    );
    const point = (datum: Record<string, unknown>): ChartTooltipPoint => ({
      datum,
      index: 0,
      label: "",
      rows: [],
    });
    const fall = result.current(point({ close: 1, high: 3, low: 0, open: 2 }));
    expect(fall.map((r) => r.color)).toEqual([
      "negative",
      "negative",
      "negative",
      "negative",
    ]);
    const gap = result.current(point({ close: null, open: "2" }));
    expect(gap[0]).toMatchObject({ color: "positive", value: null });
  });

  it("morphs when data changes with motion allowed", async () => {
    restore();
    restore = mockReducedMotion(false);
    vi.useFakeTimers();
    try {
      const { container, rerender } = render(
        <CandlestickChart animationDuration={50} data={rows}>
          <Candlestick />
        </CandlestickChart>,
      );
      rerender(
        <CandlestickChart
          animationDuration={50}
          data={rows.map((r) => ({ ...r, close: r.close + 5 }))}
        >
          <Candlestick />
        </CandlestickChart>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      expect(container.querySelectorAll('[data-mark="candle"]')).toHaveLength(
        6,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <CandlestickChart aria-label="Prices" data={rows} summary="Choppy week">
        <Candlestick />
        <ChartXAxis />
        <ChartYAxis />
      </CandlestickChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
