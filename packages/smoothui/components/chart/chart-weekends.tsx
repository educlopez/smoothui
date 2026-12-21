"use client";

import {
  categoryLength,
  categoryStep,
  rowDates,
  xValueToNumber,
} from "./chart-annotation-shared";
import { type ChartColor, chartColorAlpha } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";

const DAY = 86_400_000;

export interface WeekendOptions {
  /** Use UTC day boundaries. Defaults to false. */
  utc?: boolean;
  /** Days that count as weekend, as `Date#getDay()` numbers. Defaults to `[6, 0]`. */
  weekendDays?: number[];
}

export interface WeekendRangeOptions extends WeekendOptions {
  /** `centered` shifts each range half a day earlier, so daily points sit mid-band. Defaults to `calendar`. */
  align?: "calendar" | "centered";
}

function startOfDay(t: number, utc: boolean): Date {
  const d = new Date(t);
  if (utc) {
    d.setUTCHours(0, 0, 0, 0);
  } else {
    d.setHours(0, 0, 0, 0);
  }
  return d;
}

function nextDay(d: Date, utc: boolean): Date {
  const n = new Date(d.getTime());
  if (utc) {
    n.setUTCDate(n.getUTCDate() + 1);
  } else {
    n.setDate(n.getDate() + 1);
  }
  return n;
}

function dayOf(d: Date, utc: boolean): number {
  return utc ? d.getUTCDay() : d.getDay();
}

/**
 * Weekend spans that overlap `[start, end]`, merged across consecutive weekend days. Each range runs from midnight of
 * its first weekend day to midnight after its last one (or half a day earlier with `align: "centered"`).
 */
export function computeWeekendRanges(
  start: Date,
  end: Date,
  {
    weekendDays = [6, 0],
    utc = false,
    align = "calendar",
  }: WeekendRangeOptions = {},
): { start: Date; end: Date }[] {
  const from = start.getTime();
  const to = end.getTime();
  if (
    !(Number.isFinite(from) && Number.isFinite(to)) ||
    to <= from ||
    weekendDays.length === 0
  ) {
    return [];
  }
  const shift = align === "centered" ? DAY / 2 : 0;
  const days = new Set(weekendDays);
  const out: { start: Date; end: Date }[] = [];
  // Start one day early so a centered range that begins before `start` is still found.
  let day = startOfDay(from - DAY, utc);
  let open: Date | null = null;
  while (day.getTime() - shift <= to) {
    const weekend = days.has(dayOf(day, utc));
    if (weekend && !open) {
      open = day;
    }
    if (!weekend && open) {
      out.push({
        end: new Date(day.getTime() - shift),
        start: new Date(open.getTime() - shift),
      });
      open = null;
    }
    day = nextDay(day, utc);
  }
  if (open) {
    out.push({
      end: new Date(day.getTime() - shift),
      start: new Date(open.getTime() - shift),
    });
  }
  return out.filter((r) => r.end.getTime() > from && r.start.getTime() < to);
}

/** Runs of consecutive rows whose date falls on a weekend, as inclusive row indexes. */
export function computeWeekendIndexRuns(
  dates: (Date | null)[],
  { weekendDays = [6, 0], utc = false }: WeekendOptions = {},
): { start: number; end: number }[] {
  const days = new Set(weekendDays);
  const out: { start: number; end: number }[] = [];
  let open = -1;
  dates.forEach((d, i) => {
    const weekend = d !== null && days.has(dayOf(d, utc));
    if (weekend && open === -1) {
      open = i;
    }
    if (!weekend && open !== -1) {
      out.push({ end: i - 1, start: open });
      open = -1;
    }
  });
  if (open !== -1) {
    out.push({ end: dates.length - 1, start: open });
  }
  return out;
}

/**
 * @description Shaded weekends behind a daily series, following the chart locale's first day of the week.
 * @whenToUse Daily data where weekends behave differently, such as traffic or support volume.
 */
export interface ChartWeekendsProps extends WeekendOptions {
  /** `calendar` runs midnight to midnight; `centered` shifts half a day; `auto` centres when the chart has bars. */
  align?: "auto" | "calendar" | "centered";
  className?: string;
  /** Band scales only: the field that holds each row's date. Found automatically when unset. */
  dateKey?: string;
  /** Role of the stripes or fill. Defaults to `comparison`. */
  fill?: ChartColor;
  /** Defaults to 0.22 (pattern) or 0.04 (solid). */
  fillOpacity?: number;
  /** Diagonal stripes or a flat fill. Defaults to `pattern`. */
  fillType?: "pattern" | "solid";
  /** Draw nothing when one day is narrower than this many pixels. Defaults to 2. */
  minDayWidth?: number;
  /** Pattern for `fillType="pattern"`. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  /** Pattern tile scale. Defaults to 1.5. */
  patternScale?: number;
  /** Stripe width. Defaults to 1. */
  patternStrokeWidth?: number;
}

function ChartWeekendsImpl({
  weekendDays = [6, 0],
  utc = false,
  fillType = "pattern",
  fill = "comparison",
  fillOpacity,
  pattern = "diagonal-up",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  align = "auto",
  minDayWidth = 2,
  dateKey,
  className,
}: ChartWeekendsProps) {
  const chart = useChart();
  const id = useChartId("weekends");
  const vertical = chart.orientation === "vertical";
  const cLen = categoryLength(chart);
  const vLen = vertical ? chart.innerHeight : chart.innerWidth;
  const opacity = fillOpacity ?? (fillType === "pattern" ? 0.22 : 0.04);

  const spans: { a: number; b: number }[] = [];
  if (chart.xKind === "time") {
    // Invert the time scale from two rows to find the visible domain.
    const idx = chart.xValues
      .map((x, i) => (Number.isFinite(xValueToNumber(x)) ? i : -1))
      .filter((i) => i !== -1);
    const [i0] = idx;
    const i1 = idx.at(-1);
    if (i0 !== undefined && i1 !== undefined && i0 !== i1) {
      const t0 = xValueToNumber(chart.xValues[i0]);
      const t1 = xValueToNumber(chart.xValues[i1]);
      const p0 = chart.categoryAt(i0);
      const p1 = chart.categoryAt(i1);
      const pxPerMs = (p1 - p0) / (t1 - t0);
      if (
        Number.isFinite(pxPerMs) &&
        pxPerMs > 0 &&
        DAY * pxPerMs >= minDayWidth
      ) {
        const toTime = (p: number) => t0 + (p - p0) / pxPerMs;
        const hasBars = chart.series.some((s) => s.kind === "bar");
        const autoAlign = hasBars ? "centered" : "calendar";
        const resolvedAlign = align === "auto" ? autoAlign : align;
        for (const r of computeWeekendRanges(
          new Date(toTime(0)),
          new Date(toTime(cLen)),
          {
            align: resolvedAlign,
            utc,
            weekendDays,
          },
        )) {
          spans.push({
            a: p0 + (r.start.getTime() - t0) * pxPerMs,
            b: p0 + (r.end.getTime() - t0) * pxPerMs,
          });
        }
      }
    }
  } else if (chart.xKind === "band" || chart.xKind === "point") {
    const step = categoryStep(chart);
    if (step >= minDayWidth) {
      for (const run of computeWeekendIndexRuns(rowDates(chart, dateKey), {
        utc,
        weekendDays,
      })) {
        spans.push({
          a: chart.categoryAt(run.start) - step / 2,
          b: chart.categoryAt(run.end) + step / 2,
        });
      }
    }
  }

  const visible = spans
    .map(({ a, b }) => ({ a: Math.max(0, a), b: Math.min(cLen, b) }))
    .filter(({ a, b }) => Number.isFinite(a) && Number.isFinite(b) && b > a);
  if (visible.length === 0) {
    return null;
  }
  const paint =
    fillType === "pattern"
      ? chartPatternFill(`${id}-pattern`)
      : chartColorAlpha(fill, opacity);

  return (
    <g data-slot="chart-weekends" className={className} pointerEvents="none">
      {fillType === "pattern" && (
        <defs>
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={fill}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
            opacity={opacity}
          />
        </defs>
      )}
      {visible.map(({ a, b }) => (
        <rect
          key={`${a}-${b}`}
          data-mark="weekend"
          x={vertical ? a : 0}
          y={vertical ? 0 : a}
          width={vertical ? b - a : vLen}
          height={vertical ? vLen : b - a}
          fill={paint}
        />
      ))}
    </g>
  );
}

/**
 * Shades every weekend on a date axis, behind the series. Only spans inside the visible range are drawn, so brush zoom
 * reveals weekends that were too narrow at full range.
 */
export const ChartWeekends = withChartRole(ChartWeekendsImpl, {});
