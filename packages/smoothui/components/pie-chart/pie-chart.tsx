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
  nextPolarIndex,
  PolarFrame,
  type PolarRootProps,
  useActiveIndex,
  usePolarFrame,
  withPolarMessages,
} from "@repo/smoothui/components/polar-chart";
import { pie as d3Pie } from "d3-shape";
import * as React from "react";
import {
  groupPieData,
  type PieArcGeometry,
  type PieContextValue,
  type PieDatum,
  PieProvider,
} from "./pie-context";

/**
 * Parts of one whole as slices, or a donut with a centre value, composed from PieSlice, PieCenter and PieTicks, with keyboard navigation between slices.
 * Use it for up to five parts of one total, where the share is the message.
 */
export interface PieChartProps extends PolarRootProps {
  /** Draw the slices with a reveal. Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** Reveal duration in milliseconds. Defaults to the chart reveal duration. */
  animationDuration?: number;
  /** Corner radius of each slice in pixels. Defaults to 0. */
  cornerRadius?: number;
  /** The slices. */
  data: PieDatum[];
  /** End of the sweep in radians. Defaults to `2 * Math.PI` (full circle). */
  endAngle?: number;
  /**
   * Group the smallest slices into one "Other" slice so at most `maxSlices` are drawn. Defaults to
   * true; turn it off only when every slice must stay visible.
   */
  groupOther?: boolean;
  /** How far a hovered slice moves, in pixels; also the room kept around the pie. Defaults to 10. */
  hoverOffset?: number;
  /** Inner radius in pixels; above 0 the pie becomes a donut. Defaults to 0. */
  innerRadius?: number;
  /** Most slices drawn when `groupOther` is on. Defaults to 5. */
  maxSlices?: number;
  /** Gap between slices, in radians. Defaults to 0. */
  padAngle?: number;
  /** Changing it replays the reveal. */
  revealSignature?: string | number;
  /** Start of the sweep in radians, 0 at 12 o'clock, clockwise. Defaults to 0. */
  startAngle?: number;
}

/**
 * A pie or donut: parts of one whole, at most five by default. Compose it with one `PieSlice` per slice (or
 * `PieTicks`), `PieCenter` for a donut and `ChartLegend`.
 */
function PieChartRoot({
  data,
  innerRadius = 0,
  padAngle = 0,
  cornerRadius = 0,
  startAngle = 0,
  endAngle = 2 * Math.PI,
  hoverOffset = 10,
  groupOther = true,
  maxSlices = 5,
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
}: PieChartProps) {
  const frame = usePolarFrame("pie-chart", {
    aspectRatio,
    formatValue,
    height,
    locale,
    revealMs: animationDuration,
    size,
    valueFormat,
  });
  const { messages, motion, format, width, height: plotHeight } = frame;
  const slices = React.useMemo(() => {
    if (!Array.isArray(data)) {
      return [];
    }
    return groupOther
      ? groupPieData(data, maxSlices, messages.other)
      : [...data];
  }, [data, groupOther, maxSlices, messages.other]);
  const total = slices.reduce(
    (sum, d) => sum + Math.max(0, Number(d.value) || 0),
    0,
  );

  const arcs = React.useMemo<PieArcGeometry[]>(() => {
    const generator = d3Pie<PieDatum>()
      .sort(null)
      .value((d) => Math.max(0, Number(d.value) || 0))
      .startAngle(startAngle)
      .endAngle(endAngle);
    return generator(slices).map((a) => ({
      endAngle: a.endAngle,
      index: a.index,
      startAngle: a.startAngle,
    }));
  }, [slices, startAngle, endAngle]);

  const tweened = useTweenedNumbers(
    arcs.flatMap((a) => [a.startAngle, a.endAngle]),
    motion.replace,
  );
  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready" && animate,
    revealSignature,
  );
  const sweepEnd = startAngle + (endAngle - startAngle) * revealProgress;
  const drawn = arcs.map((a, i) => {
    const s = tweened[i * 2] ?? a.startAngle;
    const e = tweened[i * 2 + 1] ?? a.endAngle;
    const forward = endAngle >= startAngle;
    const clip = (v: number) =>
      forward ? Math.min(v, sweepEnd) : Math.max(v, sweepEnd);
    return { endAngle: clip(e), index: a.index, startAngle: clip(s) };
  });

  const radius = Math.max(0, Math.min(width, plotHeight) / 2 - hoverOffset - 2);
  const inner = Math.min(Math.max(0, innerRadius), Math.max(0, radius - 1));
  const [activeIndex, setActiveIndex] = useActiveIndex(
    hoveredIndex,
    onHoverChange,
  );
  const colorFor = React.useCallback(
    (index: number): ChartColor => {
      const c = slices[index]?.color;
      return isChartColor(c) ? c : paletteColor(index);
    },
    [slices],
  );

  const context: PieContextValue = {
    activeIndex,
    arcs,
    chartId: frame.chartId,
    colorFor,
    cornerRadius,
    data: slices,
    drawn,
    endAngle,
    format,
    hoverOffset,
    innerRadius: inner,
    interactive,
    messages,
    motion,
    padAngle,
    radius,
    revealProgress,
    setActiveIndex,
    startAngle,
    total,
  };

  const active = activeIndex === null ? undefined : slices[activeIndex];
  const announcement = active
    ? messages.activePoint(
        active.label,
        `${format.value(Math.max(0, Number(active.value) || 0))}, ${formatShare(Math.max(0, Number(active.value) || 0), total, format.locale)}`,
      )
    : "";

  return (
    <PieProvider value={context}>
      <PolarFrame
        {...props}
        frame={frame}
        name="pie-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        summary={summary}
        skeleton="disc"
        interactive={interactive}
        focusable={slices.length > 0}
        hint={messages.sliceKeyboardHint}
        announcement={announcement}
        onKeyDown={(event) => {
          const next = nextPolarIndex(event.key, activeIndex, slices.length);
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
    </PieProvider>
  );
}

export type { PieCenterProps, PieCenterRenderProps } from "./pie-center";
export { PieCenter } from "./pie-center";
export type { PieArcGeometry, PieContextValue, PieDatum } from "./pie-context";
export { groupPieData, usePie } from "./pie-context";
export type { PieSliceProps } from "./pie-slice";
// Parts of the family, so one install brings the whole chart.
export { PieSlice } from "./pie-slice";
export type { PieTicksProps } from "./pie-ticks";
export { PieTicks } from "./pie-ticks";

/** PieChart with its `messages` prop available to every part. */
export const PieChart = withPolarMessages(PieChartRoot);

export default PieChart;
