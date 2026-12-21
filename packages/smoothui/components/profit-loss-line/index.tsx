"use client";

import {
  areaPath,
  type ChartColor,
  type ChartCurve,
  type ChartFadeEdges,
  chartColorVar,
  isChartColor,
  linePath,
  resolveCurve,
  resolveFadeEdges,
  useChart,
  useChartId,
  useSeriesPoints,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { useScatterFamilyMessages } from "@repo/smoothui/components/scatter-chart";
import { cn } from "@repo/smoothui-utils";
import * as React from "react";

/** Which side of a profit/loss legend is hovered: 0 profit, 1 loss. */
type ProfitLossSide = 0 | 1 | null;

const ProfitLossHoverContext = React.createContext<{
  hovered: ProfitLossSide;
  setHovered: (side: ProfitLossSide) => void;
} | null>(null);

/** Shares the hovered side of a `ProfitLossLegend` with the `ProfitLossLine`s inside it, which dim the other side. */
export function ProfitLossLegendHoverProvider({
  children,
}: {
  children?: React.ReactNode;
}) {
  const [hovered, setHovered] = React.useState<ProfitLossSide>(null);
  const value = React.useMemo(() => ({ hovered, setHovered }), [hovered]);
  return (
    <ProfitLossHoverContext.Provider value={value}>
      {children}
    </ProfitLossHoverContext.Provider>
  );
}

/** The role of a value on a profit/loss line: `positive` at or above the baseline, `negative` below it. */
export function profitLossColor(value: number, baseline = 0): ChartColor {
  return value >= baseline ? "positive" : "negative";
}

/**
 * A line that takes the positive role above a baseline and the negative role below it, with a legend that names both sides.
 * A balance, a margin or a P&L that crosses zero.
 */
export interface ProfitLossLineProps {
  /** Draw with the chart's reveal and morph to new data. Defaults to true. */
  animate?: boolean;
  /** Value where the line changes role. Defaults to 0 (break-even). */
  baseline?: number;
  className?: string;
  /** Curve name or d3 curve. Defaults to `linear`. */
  curve?: ChartCurve;
  /** Key of the values in each row. */
  dataKey: string;
  /** Fade the line at the plot's left and right edges. Defaults to false. */
  fadeEdges?: ChartFadeEdges;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Name in the tooltip and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Role below the baseline. Defaults to `negative`. */
  negativeColor?: ChartColor;
  /** Paint of the area between the line and the baseline where it is below, such as `url(#id)` of a
   * `ChartDitherPattern` or `PatternPreset`. Unset draws no area. */
  negativeFill?: string;
  /** Role above the baseline. Defaults to `positive`. */
  positiveColor?: ChartColor;
  /** Paint of the area between the line and the baseline where it is above. Unset draws no area. */
  positiveFill?: string;
  /** Line width in pixels. Defaults to 2.5. */
  strokeWidth?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function ProfitLossLineImpl({
  dataKey,
  yAxisId = "left",
  baseline = 0,
  strokeWidth = 2.5,
  curve = "linear",
  fadeEdges = false,
  positiveColor = "positive",
  negativeColor = "negative",
  positiveFill,
  negativeFill,
  animate = true,
  className,
}: ProfitLossLineProps) {
  const chart = useChart();
  const hover = React.useContext(ProfitLossHoverContext);
  const id = useChartId("pnl");
  const points = useSeriesPoints(dataKey, { yAxisId });
  const curveFn = resolveCurve(curve);
  const d = linePath(points, curveFn, true);
  const scale = chart.valueScale(yAxisId);
  const baselineY = Math.min(chart.innerHeight, Math.max(0, scale(baseline)));
  const fillD =
    positiveFill || negativeFill
      ? areaPath(
          points.map((p) => ({ ...p, y0: baselineY })),
          curveFn,
          true,
        )
      : "";
  const fade = resolveFadeEdges(fadeEdges);
  const masked = fade.left > 0 || fade.right > 0;
  const { margin, innerWidth, innerHeight } = chart;
  const left = -margin.left;
  const fullWidth = innerWidth + margin.left + margin.right;
  const dim = (side: 0 | 1) =>
    hover?.hovered !== null &&
    hover?.hovered !== undefined &&
    hover.hovered !== side
      ? 0.25
      : 1;
  const { hover: hoverMotion } = chart.motion;
  const transition = chart.motion.reduced
    ? undefined
    : `opacity ${hoverMotion.duration}s cubic-bezier(${hoverMotion.ease.join(",")})`;

  return (
    <g
      data-slot="chart-profit-loss-line"
      data-series={dataKey}
      className={className}
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
    >
      <defs>
        <clipPath id={`${id}-above`}>
          <rect
            data-part="profit-clip"
            x={left}
            y={-margin.top}
            width={fullWidth}
            height={baselineY + margin.top}
          />
        </clipPath>
        <clipPath id={`${id}-below`}>
          <rect
            data-part="loss-clip"
            x={left}
            y={baselineY}
            width={fullWidth}
            height={innerHeight - baselineY + margin.bottom}
          />
        </clipPath>
        {masked ? (
          <>
            <linearGradient id={`${id}-fade`} x1="0" x2="1" y1="0" y2="0">
              <stop
                offset="0"
                stopColor="white"
                stopOpacity={fade.left ? 0 : 1}
              />
              <stop
                offset={fade.left / 100}
                stopColor="white"
                stopOpacity={1}
              />
              <stop
                offset={1 - fade.right / 100}
                stopColor="white"
                stopOpacity={1}
              />
              <stop
                offset="1"
                stopColor="white"
                stopOpacity={fade.right ? 0 : 1}
              />
            </linearGradient>
            <mask
              id={`${id}-mask`}
              maskUnits="userSpaceOnUse"
              x={0}
              y={-margin.top}
              width={innerWidth}
              height={chart.height}
            >
              <rect
                x={0}
                y={-margin.top}
                width={innerWidth}
                height={chart.height}
                fill={`url(#${id}-fade)`}
              />
            </mask>
          </>
        ) : null}
      </defs>
      <g mask={masked ? `url(#${id}-mask)` : undefined}>
        {positiveFill ? (
          <path
            clipPath={`url(#${id}-above)`}
            d={fillD}
            data-mark="profit-area"
            fill={positiveFill}
            opacity={dim(0)}
            style={{ transition }}
          />
        ) : null}
        {negativeFill ? (
          <path
            clipPath={`url(#${id}-below)`}
            d={fillD}
            data-mark="loss-area"
            fill={negativeFill}
            opacity={dim(1)}
            style={{ transition }}
          />
        ) : null}
        <path
          data-mark="profit"
          d={d}
          fill="none"
          stroke={chartColorVar(positiveColor)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          clipPath={`url(#${id}-above)`}
          opacity={dim(0)}
          style={{ transition }}
        />
        <path
          data-mark="loss"
          d={d}
          fill="none"
          stroke={chartColorVar(negativeColor)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          clipPath={`url(#${id}-below)`}
          opacity={dim(1)}
          style={{ transition }}
        />
      </g>
    </g>
  );
}

/**
 * A line that takes `positiveColor` above its baseline and `negativeColor` below it, split exactly where it crosses.
 * Use it in a LineChart or ComposedChart; it registers its own series, so no hidden `Line` is needed.
 */
const roleOf = (value: unknown, fallback: ChartColor): ChartColor =>
  isChartColor(value) ? value : fallback;

export const ProfitLossLine = withChartRole(ProfitLossLineImpl, {
  // The tooltip swatch and dot take the side of the hovered value; a ChartLegend entry splits between both roles.
  colorAt: (props, value) =>
    value >= (typeof props.baseline === "number" ? props.baseline : 0)
      ? roleOf(props.positiveColor, "positive")
      : roleOf(props.negativeColor, "negative"),
  colors: (props) => [
    roleOf(props.positiveColor, "positive"),
    roleOf(props.negativeColor, "negative"),
  ],
  series: "line",
  stackable: false,
});

export interface ProfitLossLegendProps extends Omit<
  React.ComponentProps<"ul">,
  "children"
> {
  /** Horizontal alignment. Defaults to `start`. */
  align?: "start" | "center" | "end";
  /** Hovered item when controlled: 0 profit, 1 loss. */
  hoveredIndex?: number | null;
  /** Label of the loss item. Defaults to `Loss`, or the chart's `messages.loss`. */
  lossLabel?: string;
  /** Role of the loss item. Defaults to `negative`. */
  negativeColor?: ChartColor;
  /** Called when the pointer enters or leaves an item. */
  onHoverChange?: (index: number | null) => void;
  /** Role of the profit item. Defaults to `positive`. */
  positiveColor?: ChartColor;
  /** Label of the profit item. Defaults to `Profit`, or the chart's `messages.profit`. */
  profitLabel?: string;
}

const ALIGN = {
  center: "justify-center",
  end: "justify-end",
  start: "justify-start",
} as const;

function ProfitLossLegendImpl({
  hoveredIndex,
  onHoverChange,
  align = "start",
  positiveColor = "positive",
  negativeColor = "negative",
  profitLabel,
  lossLabel,
  className,
  ...props
}: ProfitLossLegendProps) {
  const messages = useScatterFamilyMessages();
  const hover = React.useContext(ProfitLossHoverContext);
  const current =
    hoveredIndex === undefined ? (hover?.hovered ?? null) : hoveredIndex;
  const set = (index: ProfitLossSide) => {
    hover?.setHovered(index);
    onHoverChange?.(index);
  };
  const items = [
    { color: positiveColor, label: profitLabel ?? messages.profit },
    { color: negativeColor, label: lossLabel ?? messages.loss },
  ];
  return (
    <ul
      {...props}
      data-slot="profit-loss-legend"
      className={cn(
        "flex flex-wrap items-center gap-4 text-muted-foreground text-xs",
        ALIGN[align],
        className,
      )}
    >
      {items.map((item, i) => (
        <li
          key={item.label}
          data-hovered={current === i || undefined}
          className={cn(
            "inline-flex items-center gap-1.5 transition-opacity duration-150 ease-out motion-reduce:transition-none",
            current !== null && current !== i && "opacity-50",
          )}
          onPointerEnter={() => set(i as 0 | 1)}
          onPointerLeave={() => set(null)}
        >
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ backgroundColor: chartColorVar(item.color) }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** The profit and loss key of a profit/loss line. Inside a chart it renders under the plot. */
export const ProfitLossLegend = withChartRole(ProfitLossLegendImpl, {
  layer: "html-after",
});

export default ProfitLossLine;
