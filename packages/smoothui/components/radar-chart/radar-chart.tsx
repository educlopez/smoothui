"use client";

import {
  type ChartColor,
  isChartColor,
  nextIndexForKey,
  paletteColor,
  useRevealProgress,
} from "@repo/smoothui/components/chart";
import {
  PolarFrame,
  type PolarRootProps,
  polarPoint,
  usePolarFrame,
  withPolarMessages,
} from "@repo/smoothui/components/polar-chart";
import * as React from "react";
import {
  type RadarContextValue,
  type RadarDatum,
  type RadarMetric,
  RadarProvider,
} from "./radar-context";

/**
 * Several measures on radial axes, one closed shape per series, with keyboard navigation between metrics and series.
 * Use it for comparing a profile of five to eight measures between a few items.
 */
export interface RadarChartProps extends PolarRootProps {
  /** Draw the chart with a reveal. Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** The series, one polygon each. */
  data: RadarDatum[];
  /** Reveal duration in milliseconds. Defaults to the chart reveal duration. */
  enterDurationMs?: number;
  /** Delay before the pointer switches from one active series to another, in milliseconds. Defaults to 350. */
  hoverChangeDelayMs?: number;
  /** Number of grid levels. Defaults to 5. */
  levels?: number;
  /** A click on a point locks its series until the pointer leaves the chart or another point is clicked. Defaults to true. */
  lockOnPointClick?: boolean;
  /** Space around the web for the labels, in pixels. Defaults to 60. */
  margin?: number;
  /** Value at the outermost level. Defaults to 100. */
  maxValue?: number;
  /** The axes, clockwise from 12 o'clock. */
  metrics: RadarMetric[];
  /** Called when a point is clicked, with the series index and the metric key. */
  onPointClick?: (index: number, metricKey: string) => void;
  /** Changing it replays the reveal. */
  revealSignature?: string | number;
}

/**
 * One or more entities scored on four to eight metrics, as polygons on a web. Compose it with `RadarGrid`,
 * `RadarAxis`, `RadarLabels`, one `RadarArea` per series and `ChartLegend`.
 */
function RadarChartRoot({
  data,
  metrics,
  levels = 5,
  margin = 60,
  maxValue = 100,
  animate = true,
  enterDurationMs,
  revealSignature,
  hoverChangeDelayMs = 350,
  lockOnPointClick = true,
  onPointClick,
  size,
  height,
  aspectRatio,
  hoveredIndex,
  onHoverChange,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  locale,
  valueFormat,
  formatValue,
  children,
  ...props
}: RadarChartProps) {
  const frame = usePolarFrame("radar-chart", {
    aspectRatio,
    formatValue,
    height,
    locale,
    revealMs: enterDurationMs,
    size,
    valueFormat,
  });
  const { messages, motion, format, width, height: plotHeight } = frame;
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const axes = React.useMemo(
    () => (Array.isArray(metrics) ? metrics : []),
    [metrics],
  );
  const radius = Math.max(0, Math.min(width, plotHeight) / 2 - margin);
  const max = maxValue > 0 ? maxValue : 100;
  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready" && animate,
    revealSignature,
  );

  const [innerHovered, setInnerHovered] = React.useState<number | null>(null);
  const current = hoveredIndex === undefined ? innerHovered : hoveredIndex;
  const commit = React.useCallback(
    (index: number | null) => {
      if (hoveredIndex === undefined) {
        setInnerHovered(index);
      }
      onHoverChange?.(index);
    },
    [hoveredIndex, onHoverChange],
  );
  const [locked, setLocked] = React.useState<number | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = null;
  };
  React.useEffect(() => clearTimer, []);
  const requestHover = (index: number | null) => {
    if (locked !== null) {
      return;
    }
    clearTimer();
    if (index === current) {
      return;
    }
    if (current === null || index === null || hoverChangeDelayMs <= 0) {
      commit(index);
      return;
    }
    timer.current = setTimeout(() => commit(index), hoverChangeDelayMs);
  };
  const clickPoint = (seriesIndex: number, metricKey: string) => {
    onPointClick?.(seriesIndex, metricKey);
    if (!lockOnPointClick) {
      return;
    }
    clearTimer();
    setLocked(seriesIndex);
    commit(seriesIndex);
  };

  const [activeMetric, setActiveMetric] = React.useState<number | null>(null);
  const angleFor = React.useCallback(
    (metricIndex: number) =>
      axes.length ? (2 * Math.PI * metricIndex) / axes.length : 0,
    [axes.length],
  );
  const getPointPosition = (seriesIndex: number, metricKey: string) => {
    const metricIndex = axes.findIndex((mtr) => mtr.key === metricKey);
    const raw = Number(rows[seriesIndex]?.values?.[metricKey]);
    const value = Number.isFinite(raw) ? Math.min(max, Math.max(0, raw)) : 0;
    return polarPoint(
      angleFor(Math.max(0, metricIndex)),
      (value / max) * radius * revealProgress,
    );
  };
  const colorFor = (index: number): ChartColor => {
    const c = rows[index]?.color;
    return isChartColor(c) ? c : paletteColor(index);
  };

  const context: RadarContextValue = {
    activeMetric,
    angleFor,
    chartId: frame.chartId,
    clickPoint,
    colorFor,
    data: rows,
    format,
    getPointPosition,
    hoveredIndex: current,
    interactive,
    levels: Math.max(1, Math.floor(levels)),
    maxValue: max,
    messages,
    metrics: axes,
    motion,
    radius,
    revealProgress,
    setActiveMetric,
    setHoveredIndex: requestHover,
    width,
  };

  const valueText = (seriesIndex: number, key: string) => {
    const v = Number(rows[seriesIndex]?.values?.[key]);
    return Number.isFinite(v) ? format.value(v) : "–";
  };
  let announcement = "";
  if (activeMetric !== null && axes[activeMetric]) {
    const metric = axes[activeMetric];
    const seriesList =
      current !== null && rows[current] ? [current] : rows.map((_, i) => i);
    announcement = messages.activePoint(
      metric.label,
      seriesList
        .map((i) => `${rows[i].label} ${valueText(i, metric.key)}`)
        .join(", "),
    );
  } else if (current !== null && rows[current]) {
    announcement = messages.activePoint(
      rows[current].label,
      axes
        .map((mtr) => `${mtr.label} ${valueText(current, mtr.key)}`)
        .join(", "),
    );
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (key === "ArrowUp" || key === "ArrowDown") {
      const next = nextIndexForKey(key, current, rows.length, "vertical");
      if (next === undefined) {
        return;
      }
      event.preventDefault();
      clearTimer();
      setLocked(null);
      commit(next);
      return;
    }
    const next = nextIndexForKey(key, activeMetric, axes.length);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActiveMetric(next);
    if (key === "Escape") {
      clearTimer();
      setLocked(null);
      commit(null);
    }
  };

  return (
    <RadarProvider value={context}>
      <PolarFrame
        {...props}
        frame={frame}
        name="radar-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        summary={summary}
        skeleton="disc"
        interactive={interactive}
        focusable={axes.length > 0}
        hint={messages.radarKeyboardHint}
        announcement={announcement}
        onKeyDown={onKeyDown}
        onPointerLeave={() => {
          clearTimer();
          setLocked(null);
          commit(null);
        }}
      >
        {children}
      </PolarFrame>
    </RadarProvider>
  );
}

export type { RadarAreaProps } from "./radar-area";
// Parts of the family, so one install brings the whole chart.
export { RadarArea } from "./radar-area";
export type { RadarAxisProps } from "./radar-axis";
export { RadarAxis } from "./radar-axis";
export type {
  RadarContextValue,
  RadarDatum,
  RadarMetric,
} from "./radar-context";
export { useRadar } from "./radar-context";
export type { RadarGridProps } from "./radar-grid";
export { RadarGrid } from "./radar-grid";
export type { RadarLabelsProps } from "./radar-labels";
export { RadarLabels } from "./radar-labels";

/** RadarChart with its `messages` prop available to every part. */
export const RadarChart = withPolarMessages(RadarChartRoot);

export default RadarChart;
