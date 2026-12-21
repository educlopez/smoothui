"use client";

import type * as React from "react";
import type { CartesianChartContextValue } from "./chart-context";
import { useChartFamilyMessages } from "./chart-family-messages";
import type { ChartXValue } from "./chart-format";

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

/**
 * Strings of the annotation utilities (brush, markers, segment selection). English defaults; a root's
 * `messages` prop overrides them by key.
 */
export interface ChartAnnotationMessages {
  /** Name of the brush handle at the end of the visible range. */
  brushEnd: string;
  /** Name of the brush as a whole. */
  brushRegion: string;
  /** Name of the brush handle at the start of the visible range. */
  brushStart: string;
  /** Name of a marker badge that groups several events on one day. */
  markerGroup: (count: number, titles: string) => string;
  /** Line under the marker tooltip when more markers share the day than it lists. */
  markerMore: (count: number) => string;
  /** How to select a range from the keyboard. */
  segmentHint: string;
  /** Announcement of a selected range. */
  segmentSelected: (from: string, to: string) => string;
}

export const chartAnnotationMessages: ChartAnnotationMessages = {
  brushEnd: "End of the visible range",
  brushRegion: "Visible range",
  brushStart: "Start of the visible range",
  markerGroup: (count, titles) => `${count} events: ${titles}`,
  markerMore: (count) => `+${count} more`,
  segmentHint: "Hold Shift with the arrow keys to select a range.",
  segmentSelected: (from, to) => `Selected from ${from} to ${to}`,
};

/** The annotation strings, with any override the root received under `messages`. */
export function useAnnotationMessages(): ChartAnnotationMessages {
  return useChartFamilyMessages(chartAnnotationMessages);
}

/** Milliseconds of a date-like category, the number itself for numbers, NaN otherwise. */
export function xValueToNumber(value: ChartXValue | undefined | null): number {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }
  return Number.NaN;
}

/** True when the chart places categories on a continuous scale (dates or numbers). */
export function isContinuous(chart: CartesianChartContextValue): boolean {
  return chart.xKind === "time" || chart.xKind === "linear";
}

/** Row index whose category matches `value` (same instant for dates, same label otherwise); -1 when none. */
export function rowIndexOf(
  chart: CartesianChartContextValue,
  value: ChartXValue,
): number {
  const target = xValueToNumber(value);
  return chart.xValues.findIndex((x) => {
    if (String(x) === String(value)) {
      return true;
    }
    const n = xValueToNumber(x);
    return Number.isFinite(n) && Number.isFinite(target) && n === target;
  });
}

/** Gap in pixels between two neighbouring rows along the category axis. */
export function categoryStep(chart: CartesianChartContextValue): number {
  if (chart.data.length > 1) {
    const step = chart.categoryAt(1) - chart.categoryAt(0);
    if (Number.isFinite(step) && step !== 0) {
      return Math.abs(step);
    }
  }
  return chart.orientation === "vertical"
    ? chart.innerWidth
    : chart.innerHeight;
}

/**
 * Pixel of a category value along the category axis. Continuous scales place any value (between rows too, and past
 * the data); band and point scales place the matching row, or NaN.
 */
export function categoryPixelOf(
  chart: CartesianChartContextValue,
  value: ChartXValue,
): number {
  if (isContinuous(chart)) {
    if (chart.xKind === "time") {
      const n = xValueToNumber(value);
      return Number.isFinite(n) ? chart.categoryPixel(new Date(n)) : Number.NaN;
    }
    return chart.categoryPixel(
      typeof value === "number" ? value : Number(value),
    );
  }
  const i = rowIndexOf(chart, value);
  return i === -1 ? Number.NaN : chart.categoryAt(i);
}

/** Length of the category axis in pixels. */
export function categoryLength(chart: CartesianChartContextValue): number {
  return chart.orientation === "vertical"
    ? chart.innerWidth
    : chart.innerHeight;
}

/** Length of the value axis in pixels. */
export function valueLength(chart: CartesianChartContextValue): number {
  return chart.orientation === "vertical"
    ? chart.innerHeight
    : chart.innerWidth;
}

/**
 * Date of each row, for band and point scales: the category when it is a date, else the `dateKey` field, else the
 * first field holding a `Date` or a `YYYY-MM-DD` string.
 */
export function rowDates(
  chart: CartesianChartContextValue,
  dateKey?: string,
): (Date | null)[] {
  const parse = (raw: unknown): Date | null => {
    if (raw instanceof Date) {
      return Number.isNaN(raw.getTime()) ? null : raw;
    }
    if (typeof raw === "string" && ISO_DATE_PREFIX.test(raw)) {
      const d = new Date(raw.length === 10 ? `${raw}T00:00:00` : raw);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof raw === "number" && chart.xKind === "time") {
      return new Date(raw);
    }
    return null;
  };
  return chart.data.map((row, i) => {
    if (dateKey) {
      return parse(row[dateKey]);
    }
    const own = parse(chart.xValues[i]);
    if (own) {
      return own;
    }
    for (const value of Object.values(row)) {
      const d = parse(value);
      if (d) {
        return d;
      }
    }
    return null;
  });
}

/** Gradient line of a fade along `direction` inside the rectangle (user space). */
function fadeLine(
  direction: "horizontal" | "vertical" | "custom",
  box: { x: number; y: number; width: number; height: number },
  custom: { x1?: number; y1?: number; x2?: number; y2?: number },
) {
  const { x, y, width, height } = box;
  if (direction === "custom") {
    return {
      x1: custom.x1 ?? x,
      x2: custom.x2 ?? x + width,
      y1: custom.y1 ?? y,
      y2: custom.y2 ?? y,
    };
  }
  if (direction === "horizontal") {
    return { x1: x, x2: x + width, y1: 0, y2: 0 };
  }
  return { x1: 0, x2: 0, y1: y, y2: y + height };
}

/** True once the series have finished their first appearance. */
export function useRevealed(chart: CartesianChartContextValue): boolean {
  return chart.revealProgress >= 1;
}

/** Opacity transition style for parts that fade in after the reveal; instant under reduced motion. */
export function fadeInStyle(
  chart: CartesianChartContextValue,
  visible: boolean,
): React.CSSProperties {
  const ms = chart.motion.reduced
    ? 0
    : Math.round(chart.motion.replace.duration * 1000);
  return {
    opacity: visible ? 1 : 0,
    transition: ms ? `opacity ${ms}ms ease-out` : undefined,
  };
}

export interface FadeStops {
  /** Fade at the end of the gradient, 0–0.5. */
  end: number;
  /** Fade at the start of the gradient, 0–0.5. */
  start: number;
}

/**
 * A mask that fades its content along one direction inside a rectangle (user space). Returns nothing when both fades
 * are zero; check `hasFade` before pointing at it.
 */
export function FadeMask({
  id,
  x,
  y,
  width,
  height,
  direction,
  fade,
  x1,
  y1,
  x2,
  y2,
}: {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  direction: "horizontal" | "vertical" | "custom";
  fade: FadeStops;
  /** Gradient line for `custom`, in user space. */
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}) {
  // Each side up to the whole length; when both are set they meet in the middle at most.
  const both = fade.start > 0 && fade.end > 0;
  const start = Math.min(both ? 0.5 : 1, Math.max(0, fade.start));
  const end = Math.min(both ? 0.5 : 1, Math.max(0, fade.end));
  const line = fadeLine(direction, { height, width, x, y }, { x1, x2, y1, y2 });
  return (
    <>
      <linearGradient
        id={`${id}-gradient`}
        gradientUnits="userSpaceOnUse"
        {...line}
      >
        <stop offset="0" stopColor="white" stopOpacity={start ? 0 : 1} />
        <stop offset={start} stopColor="white" stopOpacity={1} />
        <stop offset={1 - end} stopColor="white" stopOpacity={1} />
        <stop offset="1" stopColor="white" stopOpacity={end ? 0 : 1} />
      </linearGradient>
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        x={x}
        y={y}
        width={Math.max(0, width)}
        height={Math.max(0, height)}
      >
        <rect
          x={x}
          y={y}
          width={Math.max(0, width)}
          height={Math.max(0, height)}
          fill={`url(#${id}-gradient)`}
        />
      </mask>
    </>
  );
}

export function hasFade(fade: FadeStops): boolean {
  return fade.start > 0 || fade.end > 0;
}
