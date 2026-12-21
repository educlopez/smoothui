import { render, renderHook } from "@testing-library/react";
import { curveLinear, curveMonotoneX, curveStep } from "d3-shape";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextIndexForKey } from "../chart-a11y";
import { resolveLabelCount } from "../chart-axes";
import { withBollingerBands } from "../chart-band";
import { chartCenterSide } from "../chart-center-stat";
import {
  chartColorAlpha,
  chartColorVar,
  divergingColor,
  isChartColor,
  paletteColor,
  sequentialColor,
} from "../chart-colors";
import { resolveCurve } from "../chart-curves";
import { createChartFormatters, useChartFormat } from "../chart-format";
import { staggerDelay } from "../chart-motion";
import {
  PATTERN_PRESET_GROUPS,
  PATTERN_PRESETS,
  PatternPreset,
  PatternTile,
  patternPresetTile,
} from "../chart-pattern-presets";
import {
  CHART_PATTERN_PRESETS,
  ChartPattern,
  chartPatternFill,
} from "../chart-patterns";
import {
  buildProjectionPath,
  projectionXDomain,
} from "../chart-projection-line";
import {
  computeWeekendIndexRuns,
  computeWeekendRanges,
} from "../chart-weekends";
import {
  formatNumber,
  formatNumberParts,
  useFormatNumber,
} from "../format-number";
import { parseAspectRatio } from "../use-chart-dimensions";

describe("formatNumber", () => {
  it("groups thousands and uses a real minus sign", () => {
    expect(formatNumber(-12_400.5)).toBe("−12,400.5");
    expect(formatNumber(8212, {}, "es-ES")).toBe("8.212");
  });

  it("formats currency with the currency's digits and compact form", () => {
    expect(
      formatNumber(1234.5, { currency: "EUR", style: "currency" }, "es-ES"),
    ).toMatch(/^1\.234,50\s€$/);
    expect(
      formatNumber(48_300, {
        compact: true,
        currency: "USD",
        style: "currency",
      }),
    ).toBe("$48.3K");
  });

  it("falls back to a plain number and warns once when currency is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(formatNumber(12.345, { style: "currency" })).toBe("12.35");
    formatNumber(1, { style: "currency" });
    expect(warn.mock.calls.length).toBeLessThanOrEqual(1);
    warn.mockRestore();
  });

  it("treats percent as points and honours fraction digits", () => {
    expect(formatNumber(12.5, { style: "percent" })).toBe("12.5%");
    expect(
      formatNumber(12, {
        maximumFractionDigits: 1,
        minimumFractionDigits: 3,
        style: "percent",
      }),
    ).toBe("12.0%");
  });

  it("scales durations and bytes to a readable unit", () => {
    expect(formatNumber(5400, { style: "duration" })).toBe("1.5 hr");
    expect(formatNumber(0, { style: "duration", unit: "minute" })).toBe(
      "0 min",
    );
    expect(formatNumber(250, { style: "duration", unit: "millisecond" })).toBe(
      "250 ms",
    );
    expect(formatNumber(1_500_000, { style: "bytes" })).toBe("1.5 MB");
    expect(formatNumber(-2048, { style: "bytes" })).toBe("−2 kB");
  });

  it("appends a literal unit and a sign", () => {
    expect(formatNumber(42, { signDisplay: "always", unit: "users" })).toBe(
      "+42\u202fusers",
    );
    expect(formatNumber(4100, { compact: true })).toBe("4.1K");
  });

  it("returns parts for styling", () => {
    const types = formatNumberParts(1.5, { unit: "x" }).map((p) => p.type);
    expect(types).toEqual([
      "integer",
      "decimal",
      "fraction",
      "literal",
      "unit",
    ]);
  });

  it("builds a formatter with shared defaults", () => {
    const { result } = renderHook(() =>
      useFormatNumber({ maximumFractionDigits: 0, style: "percent" }, "en-US"),
    );
    expect(result.current(12.6)).toBe("13%");
    expect(result.current(12.6, { maximumFractionDigits: 1 })).toBe("12.6%");
    const plain = renderHook(() => useFormatNumber(undefined, "en-US"));
    expect(plain.result.current(1000)).toBe("1,000");
  });
});

describe("chart formatters", () => {
  it("formats ticks compact, values in full and dates short and long", () => {
    const f = createChartFormatters("en-US");
    expect(f.tick(48_000)).toBe("48K");
    expect(f.tick(2.25)).toBe("2.3");
    expect(f.value(48_000)).toBe("48,000");
    const date = new Date(2026, 2, 5);
    expect(f.x(date)).toBe("Mar 5");
    expect(f.xLong(date)).toBe("Mar 5, 2026");
    expect(f.x(1500)).toBe("1,500");
    expect(f.x("Q1")).toBe("Q1");
    expect(f.xLong("Q1")).toBe("Q1");
    expect(f.x(new Date(Number.NaN))).toBe("Invalid Date");
  });

  it("lets functions win over options", () => {
    const f = createChartFormatters("en-US", {
      formatValue: (v) => `v${v}`,
      formatX: (x) => `x${String(x)}`,
    });
    expect(f.tick(1)).toBe("v1");
    expect(f.value(2)).toBe("v2");
    expect(f.x("a")).toBe("xa");
    expect(f.xLong("b")).toBe("xb");
  });

  it("resolves the browser locale when none is given", () => {
    const { result } = renderHook(() =>
      useChartFormat({
        valueFormat: { maximumFractionDigits: 0 },
        xFormat: { year: "numeric" },
      }),
    );
    expect(result.current.locale).toBe(navigator.language);
    expect(result.current.value(1.6)).toBe("2");
    expect(result.current.x(new Date(2026, 0, 1))).toBe("2026");
  });
});

describe("chart colours", () => {
  it("maps roles and palette positions to CSS variables", () => {
    expect(isChartColor("chart-1")).toBe(true);
    expect(isChartColor("hotpink")).toBe(false);
    expect(isChartColor(3)).toBe(false);
    expect(paletteColor(0)).toBe(paletteColor(6));
    expect(paletteColor(-1)).toBe(paletteColor(5));
    expect(chartColorVar(undefined, 1)).toBe(chartColorVar(paletteColor(1)));
    expect(chartColorAlpha("positive", 2)).toContain("100%");
    expect(chartColorAlpha("positive", -1)).toContain(" 0%");
  });

  it("builds sequential and diverging ramps", () => {
    expect(sequentialColor(0)).toContain("12%");
    expect(sequentialColor(1, "chart-2")).toContain("100%");
    expect(sequentialColor(Number.NaN)).toContain("12%");
    expect(divergingColor(-0.5)).toContain(chartColorVar("negative"));
    expect(divergingColor(2)).toContain("100%");
    expect(divergingColor(Number.NaN)).toContain(chartColorVar("positive"));
  });
});

describe("small helpers", () => {
  it("resolves curves by name or factory", () => {
    expect(resolveCurve(undefined)).toBe(curveMonotoneX);
    expect(resolveCurve("linear")).toBe(curveLinear);
    expect(resolveCurve(curveStep)).toBe(curveStep);
    expect(resolveCurve("nope" as "linear")).toBe(curveMonotoneX);
  });

  it("maps keys to the next index", () => {
    expect(nextIndexForKey("ArrowRight", null, 5)).toBe(0);
    expect(nextIndexForKey("ArrowRight", 4, 5)).toBe(4);
    expect(nextIndexForKey("ArrowLeft", null, 5)).toBe(4);
    expect(nextIndexForKey("ArrowLeft", 0, 5)).toBe(0);
    expect(nextIndexForKey("ArrowDown", 1, 5, "vertical")).toBe(2);
    expect(nextIndexForKey("ArrowUp", 1, 5, "vertical")).toBe(0);
    expect(nextIndexForKey("Home", 3, 5)).toBe(0);
    expect(nextIndexForKey("End", 0, 5)).toBe(4);
    expect(nextIndexForKey("Escape", 2, 5)).toBeNull();
    expect(nextIndexForKey("Tab", 2, 5)).toBeUndefined();
    expect(nextIndexForKey("Home", null, 0)).toBeUndefined();
  });

  it("parses aspect ratios", () => {
    expect(parseAspectRatio("16 / 9")).toBeCloseTo(16 / 9);
    expect(parseAspectRatio("2")).toBe(2);
    expect(parseAspectRatio(1.5)).toBe(1.5);
    expect(parseAspectRatio(0)).toBeUndefined();
    expect(parseAspectRatio("wide")).toBeUndefined();
    expect(parseAspectRatio(undefined)).toBeUndefined();
  });

  it("resolves responsive label counts", () => {
    const count = { base: 3, lg: 8, md: 6, sm: 4, xl: 10 };
    expect(resolveLabelCount(5, 100)).toBe(5);
    expect(resolveLabelCount(count, 320)).toBe(3);
    expect(resolveLabelCount(count, 700)).toBe(4);
    expect(resolveLabelCount(count, 800)).toBe(6);
    expect(resolveLabelCount(count, 1100)).toBe(8);
    expect(resolveLabelCount(count, 1300)).toBe(10);
  });

  it("caps stagger delays and sizes the centre square", () => {
    expect(staggerDelay(0, 0.05)).toBe(0);
    expect(staggerDelay(20, 0.05, 0.1)).toBeCloseTo(0.1 + 7 * 0.05);
    expect(staggerDelay(-3, 0.05)).toBe(0);
    expect(chartCenterSide(50, 5)).toBeCloseTo(50 * Math.SQRT2 - 10);
    expect(chartCenterSide(10)).toBeCloseTo(10 * Math.SQRT2 - 4);
    expect(chartCenterSide(1, 10)).toBe(0);
  });
});

describe("weekends", () => {
  it("merges Saturday and Sunday into one range", () => {
    // 2 Mar 2026 is a Monday.
    const ranges = computeWeekendRanges(
      new Date(2026, 2, 2),
      new Date(2026, 2, 16),
    );
    expect(ranges).toHaveLength(2);
    expect(ranges[0].start).toEqual(new Date(2026, 2, 7));
    expect(ranges[0].end).toEqual(new Date(2026, 2, 9));
  });

  it("centres ranges, supports UTC and custom days, and rejects bad input", () => {
    const centered = computeWeekendRanges(
      new Date(2026, 2, 2),
      new Date(2026, 2, 9),
      { align: "centered" },
    );
    expect(centered[0].start.getHours()).toBe(12);
    const utc = computeWeekendRanges(
      new Date(Date.UTC(2026, 2, 2)),
      new Date(Date.UTC(2026, 2, 8)),
      { utc: true, weekendDays: [5] },
    );
    expect(utc).toHaveLength(1);
    expect(utc[0].start.getUTCDay()).toBe(5);
    // A range that ends on a weekend stays open to the end.
    expect(
      computeWeekendRanges(new Date(2026, 2, 6), new Date(2026, 2, 7, 12)),
    ).toHaveLength(1);
    expect(
      computeWeekendRanges(new Date(2026, 2, 9), new Date(2026, 2, 2)),
    ).toEqual([]);
    expect(
      computeWeekendRanges(new Date(2026, 2, 2), new Date(2026, 2, 9), {
        weekendDays: [],
      }),
    ).toEqual([]);
  });

  it("finds runs of weekend rows", () => {
    expect(
      computeWeekendIndexRuns([new Date(Date.UTC(2026, 2, 7, 12))], {
        utc: true,
      }),
    ).toEqual([{ end: 0, start: 0 }]);
    const dates: (Date | null)[] = Array.from(
      { length: 8 },
      (_, i) => new Date(2026, 2, 5 + i),
    );
    dates[1] = null;
    expect(computeWeekendIndexRuns(dates)).toEqual([{ end: 3, start: 2 }]);
    expect(
      computeWeekendIndexRuns(dates.slice(0, 3), { weekendDays: [6] }),
    ).toEqual([{ end: 2, start: 2 }]);
  });
});

describe("projections", () => {
  const rows = [1, 2, 3, 4].map((v, i) => ({
    date: new Date(2026, 0, 1 + i),
    value: v * 10,
  }));

  it("extrapolates with a regression and with the last segment", () => {
    const fit = buildProjectionPath({
      horizonPoints: 2,
      mode: "auto",
      seriesKey: "value",
      sourceData: rows,
    });
    expect(fit).toHaveLength(2);
    expect(fit[1].value).toBeCloseTo(60);
    expect(fit[1].date).toEqual(new Date(2026, 0, 6));

    const stepped = buildProjectionPath({
      autoMethod: "lastSegment",
      horizonPoints: 3,
      mode: "auto",
      pathDensity: "stepped",
      seriesKey: "value",
      sourceData: rows,
    });
    expect(stepped.map((p) => p.value)).toEqual([40, 50, 60, 70]);
  });

  it("runs to a target, follows manual points and handles numbers", () => {
    const target = buildProjectionPath({
      endValue: 100,
      mode: "target",
      seriesKey: "value",
      sourceData: rows,
    });
    expect(target.at(-1)?.value).toBe(100);
    const manual = buildProjectionPath({
      mode: "manual",
      points: [{ date: 9, value: 1 }],
      seriesKey: "value",
      sourceData: rows,
    });
    expect(manual).toHaveLength(2);
    const numeric = buildProjectionPath({
      autoMethod: "lastSegment",
      mode: "auto",
      seriesKey: "y",
      sourceData: [{ x: 0, y: 5 }],
      xDataKey: "x",
    });
    expect(numeric[1]).toEqual({ date: 6, value: 5 });
    expect(
      buildProjectionPath({
        mode: "auto",
        seriesKey: "none",
        sourceData: rows,
      }),
    ).toEqual([]);
  });

  it("finds the x domain of rows and a projection", () => {
    const domain = projectionXDomain(rows, [
      { date: new Date(2026, 0, 9), value: 1 },
    ]);
    expect(domain?.[1]).toEqual(new Date(2026, 0, 9));
    expect(projectionXDomain([{ x: 1 }], [{ date: 5, value: 0 }], "x")).toEqual(
      [1, 5],
    );
    expect(projectionXDomain([], [])).toBeUndefined();
  });
});

describe("Bollinger bands", () => {
  it("writes a moving average and bands once the window is full", () => {
    const out = withBollingerBands([{ v: 1 }, { v: 3 }, { v: "" }, { v: 5 }], {
      dataKey: "v",
      minPeriods: 2,
      period: 2,
    });
    expect(out[0].vSma).toBeNull();
    expect(out[1].vSma).toBe(2);
    expect(out[1].vUpper).toBe(4);
    expect(out[1].vLower).toBe(0);
    expect(out[2].vSma).toBeNull();
    const named = withBollingerBands([{ v: null }, { v: 2 }], {
      dataKey: "v",
      lowerKey: "lo",
      middleKey: "mid",
      period: 1,
      upperKey: "hi",
    });
    expect(named[1]).toMatchObject({ hi: 2, lo: 2, mid: 2 });
  });
});

describe("patterns", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("draws every chart pattern preset", () => {
    const { container } = render(
      <svg>
        <title>Patterns</title>
        <defs>
          {CHART_PATTERN_PRESETS.map((preset) => (
            <ChartPattern id={`p-${preset}`} key={preset} preset={preset} />
          ))}
          <ChartPattern id="tinted" tint={0.3} />
          <ChartPattern id="tiled" tileBackground="muted" />
        </defs>
      </svg>,
    );
    const patterns = container.querySelectorAll('[data-slot="chart-pattern"]');
    expect(patterns).toHaveLength(CHART_PATTERN_PRESETS.length + 2);
    for (const pattern of patterns) {
      expect(pattern.children.length).toBeGreaterThan(0);
    }
    expect(container.querySelector("#tinted rect")).toBeTruthy();
    expect(container.querySelector("#tiled rect")).toBeTruthy();
    expect(chartPatternFill("x")).toBe("url(#x)");
  });

  it("draws every preset of the shared catalogue", () => {
    const { container } = render(
      <svg>
        <title>Patterns</title>
        <defs>
          {PATTERN_PRESETS.map((preset) => (
            <PatternPreset id={`pp-${preset}`} key={preset} preset={preset} />
          ))}
          <PatternPreset id="bg" tileBackground="muted" />
          <PatternPreset id="clear" tint={0} />
        </defs>
      </svg>,
    );
    expect(
      container.querySelectorAll('[data-slot="chart-pattern-preset"]'),
    ).toHaveLength(PATTERN_PRESETS.length + 2);
    expect(container.querySelector("#clear > rect")).toBeNull();
    for (const preset of PATTERN_PRESETS) {
      expect(patternPresetTile(preset).shapes.length).toBeGreaterThan(0);
    }
    const grouped = Object.values(PATTERN_PRESET_GROUPS).flat();
    expect(new Set(grouped).size).toBe(PATTERN_PRESETS.length);
  });

  it("renders a swatch, decorative unless labelled", () => {
    const { container, getByRole } = render(
      <>
        <PatternTile preset="dots" />
        <PatternTile label="Forecast" preset="grid" size={16} />
      </>,
    );
    expect(getByRole("img", { name: "Forecast" })).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="chart-pattern-tile"][aria-hidden]'),
    ).toBeTruthy();
  });
});
