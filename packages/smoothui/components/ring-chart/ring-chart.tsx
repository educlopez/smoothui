"use client";

import {
  type ChartColor,
  isChartColor,
  paletteColor,
  useRevealProgress,
  useTweenedNumbers,
} from "@repo/smoothui/components/chart";
import {
  formatShare,
  hasPolarChild,
  nextPolarIndex,
  PolarFrame,
  type PolarRootProps,
  useActiveIndex,
  usePolarFrame,
  withPolarMessages,
} from "@repo/smoothui/components/polar-chart";
import * as React from "react";
import {
  type RingContextValue,
  type RingDatum,
  type RingGeometry,
  RingProvider,
  ringFraction,
} from "./ring-context";
import { RingGrid } from "./ring-grid";

/**
 * Concentric rings, each filled to its share of its own maximum, with a centre value and labels.
 * Use it for several progress values side by side, such as goals or quotas. Choose PieChart for parts of one whole, Gauge for a single value.
 */
export interface RingChartProps extends PolarRootProps {
  /** Draw the rings with a reveal. Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** Reveal duration in milliseconds. Defaults to the chart reveal duration. */
  animationDuration?: number;
  /** Inner radius of the innermost ring in pixels. Defaults to 60. */
  baseInnerRadius?: number;
  /** The rings; the first one is drawn outermost. */
  data: RingDatum[];
  /** End of the arc in radians. Defaults to `2 * Math.PI` (full circle). */
  endAngle?: number;
  /** Space between the outermost ring and the edge, in pixels. Defaults to 8, or 32 with a `RingGrid`. */
  padding?: number;
  /** Changing it replays the reveal. */
  revealSignature?: string | number;
  /** Gap between rings in pixels. Defaults to 6. */
  ringGap?: number;
  /** Start of the arc in radians, 0 at 12 o'clock, clockwise. Defaults to 0. */
  startAngle?: number;
  /** Width of each ring in pixels. Defaults to 12. */
  strokeWidth?: number;
}

/**
 * Progress towards several goals at once, one concentric ring each, like an activity tracker. Compose it with one
 * `Ring` per datum, `RingCenter`, `RingGrid`, `RingLabels` and `ChartLegend`.
 */
function RingChartRoot({
  data,
  strokeWidth = 12,
  ringGap = 6,
  baseInnerRadius = 60,
  startAngle = 0,
  endAngle = 2 * Math.PI,
  padding,
  animate = true,
  animationDuration,
  revealSignature,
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
}: RingChartProps) {
  const frame = usePolarFrame("ring-chart", {
    aspectRatio,
    formatValue,
    height,
    locale,
    revealMs: animationDuration,
    size,
    valueFormat,
  });
  const { messages, motion, format, width, height: plotHeight } = frame;
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const count = rows.length;
  const pad = padding ?? (hasPolarChild(children, RingGrid) ? 32 : 8);
  const needed =
    baseInnerRadius + count * strokeWidth + Math.max(0, count - 1) * ringGap;
  const available = Math.max(0, Math.min(width, plotHeight) / 2 - pad);
  const scale = needed > 0 ? Math.min(1, available / needed) : 1;
  const rings: RingGeometry[] = rows.map((_, index) => {
    const fromInside = count - 1 - index;
    const inner =
      (baseInnerRadius + fromInside * (strokeWidth + ringGap)) * scale;
    return {
      index,
      innerRadius: inner,
      outerRadius: inner + strokeWidth * scale,
    };
  });

  const progress = rows.map(ringFraction);
  const tweened = useTweenedNumbers(progress, motion.replace);
  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready" && animate,
    revealSignature,
  );
  const drawnProgress = progress.map(
    (p, i) => (tweened[i] ?? p) * revealProgress,
  );
  const total = rows.reduce((sum, r) => sum + (Number(r.value) || 0), 0);
  const [activeIndex, setActiveIndex] = useActiveIndex(
    hoveredIndex,
    onHoverChange,
  );
  const colorFor = React.useCallback(
    (index: number): ChartColor => {
      const c = rows[index]?.color;
      return isChartColor(c) ? c : paletteColor(index);
    },
    [rows],
  );

  const context: RingContextValue = {
    activeIndex,
    chartId: frame.chartId,
    colorFor,
    data: rows,
    drawnProgress,
    endAngle,
    format,
    interactive,
    messages,
    motion,
    progress,
    revealProgress,
    rings,
    setActiveIndex,
    startAngle,
    strokeWidth: strokeWidth * scale,
    total,
  };

  const active = activeIndex === null ? undefined : rows[activeIndex];
  const announcement = active
    ? messages.activePoint(
        active.label,
        `${format.value(Number(active.value) || 0)} / ${format.value(Number(active.maxValue) || 0)}, ${formatShare(Number(active.value) || 0, Number(active.maxValue) || 0, format.locale)}`,
      )
    : "";

  return (
    <RingProvider value={context}>
      <PolarFrame
        {...props}
        frame={frame}
        name="ring-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        summary={summary}
        skeleton="disc"
        interactive={interactive}
        focusable={count > 0}
        hint={messages.sliceKeyboardHint}
        announcement={announcement}
        onKeyDown={(event) => {
          const next = nextPolarIndex(event.key, activeIndex, count);
          if (next === undefined) {
            return;
          }
          event.preventDefault();
          setActiveIndex(next);
        }}
        onPointerLeave={() => setActiveIndex(null)}
      >
        {children}
      </PolarFrame>
    </RingProvider>
  );
}

export type { RingCenterProps, RingCenterRenderProps } from "./ring-center";
export { RingCenter } from "./ring-center";
export type { RingContextValue, RingDatum, RingGeometry } from "./ring-context";
export { ringFraction, useRing } from "./ring-context";
export type { RingGridProps } from "./ring-grid";
export { RingGrid } from "./ring-grid";
export type { RingLabelsProps } from "./ring-labels";
export { RingLabels } from "./ring-labels";
export type { RingProps } from "./ring-series";
// Parts of the family, so one install brings the whole chart.
export { Ring } from "./ring-series";

/** RingChart with its `messages` prop available to every part. */
export const RingChart = withPolarMessages(RingChartRoot);

export default RingChart;
