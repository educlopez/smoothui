"use client";

import {
  CHART_CHROME,
  type ChartA11yProps,
  type ChartColor,
  type ChartFormatProps,
  type ChartMargin,
  ChartMessagesProvider,
  ChartPattern,
  type ChartPatternPreset,
  type ChartStatusProps,
  staggerDelay as cappedStagger,
  chartColorAlpha,
  chartColorVar,
  chartPointerExit,
  nextIndexForKey,
  parseAspectRatio,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
} from "@repo/smoothui/components/chart";
import {
  estimateLabelWidth,
  FlowChartFrame,
  type FlowChartMessagesInput,
  useFlowChartMessages,
} from "@repo/smoothui/components/flow-chart";
import { cn } from "@repo/smoothui-utils";
import { motion as m } from "motion/react";
import * as React from "react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

const FUNNEL_START = 0;

/** One stage of a funnel. */
export interface FunnelStage {
  /** Role of this stage; wins over the chart `color`. */
  color?: ChartColor;
  /** Text shown instead of the formatted value. */
  displayValue?: string;
  /** Paint of this stage's solid ring instead of its role, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`; wins over the chart `fill`, `gradient` and `color`. */
  fill?: string;
  /** Two roles for a gradient along the flow; wins over `color`. */
  gradient?: [ChartColor, ChartColor];
  /** Stage name. */
  label: string;
  /** Pattern drawn over the innermost ring of this stage. */
  pattern?: ChartPatternPreset;
  /** Value of the stage; the first stage is 100%. */
  value: number;
}

/** Background bands and lines behind the stages. */
export interface FunnelGridConfig {
  /** Role of the bands. Defaults to `muted`. */
  bandColor?: ChartColor;
  /** Alternating bands behind the stages. Defaults to true. */
  bands?: boolean;
  /** Role of the lines. Defaults to the border role. */
  lineColor?: ChartColor;
  lineOpacity?: number;
  /** Lines between stages. Defaults to true. */
  lines?: boolean;
  lineWidth?: number;
}

/**
 * Props of `FunnelChart`: the stages, their look, the labels and the shared format, state and accessibility props.
 * Conversion through ordered steps: visits, sign-ups, purchases. Use a bar chart when the steps are not a sequence.
 */
export interface FunnelChartProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    Omit<ChartFormatProps, "xFormat" | "formatX">,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages"> {
  /** Play the entrance. Defaults to true. */
  animate?: boolean;
  /** CSS aspect ratio when `height` is unset. Defaults to `"2 / 1"` (horizontal) or `"4 / 3"` (vertical). */
  aspectRatio?: string;
  /** SVG children drawn over the stages, in the plot's user space: pattern definitions (`ChartDitherPattern`,
   * `PatternPreset`) the `fill` props point at, or a `ShaderReveal`. */
  children?: React.ReactNode;
  /** Role of every stage. Defaults to `chart-1`. */
  color?: ChartColor;
  /** The stages, in order. The first one is 100%. */
  data: FunnelStage[];
  /** Curved or straight joins between stages. Defaults to `curved`. */
  edges?: "curved" | "straight";
  /** Paint of every stage's solid ring instead of its role, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. A stage's own `fill` wins. */
  fill?: string;
  /** Writes a percentage (0–100). Defaults to a whole percent in the chart locale. */
  formatPercentage?: (percent: number) => string;
  /** Gap between stages in pixels. Defaults to 4. */
  gap?: number;
  /** Background bands and lines between stages. Defaults to false. */
  grid?: boolean | FunnelGridConfig;
  /** Fixed height in pixels. Wins over `aspectRatio`. */
  height?: number;
  /** The stage the pointer or keyboard is on, when controlled. */
  hoveredIndex?: number | null;
  /** Turn off pointer and keyboard exploration. Defaults to true. */
  interactive?: boolean;
  /** Alignment of grouped labels. Defaults to `center`. */
  labelAlign?: "center" | "start" | "end";
  /** `spread` places the share, value and name in their own bands; `grouped` keeps them together. Defaults to `spread`. */
  labelLayout?: "spread" | "grouped";
  /** Stack direction of grouped labels. Defaults to `vertical` for a horizontal funnel, `horizontal` otherwise. */
  labelOrientation?: "vertical" | "horizontal";
  /** Concentric halo rings per stage, the innermost solid. Defaults to 3. */
  layers?: number;
  /** Space around the funnel. */
  margin?: Partial<ChartMargin>;
  /** Replaces any of the English strings, shared (`chart`, `loading`...) or of the funnel (`funnelStage`...). */
  messages?: FlowChartMessagesInput;
  /** Called when the active stage changes. */
  onHoverChange?: (index: number | null) => void;
  /** `horizontal` flows left to right; `vertical` flows top to bottom. Defaults to `horizontal`. */
  orientation?: "horizontal" | "vertical";
  /** Pattern drawn over the innermost ring of every stage. */
  pattern?: ChartPatternPreset;
  /** Show the stage names. Defaults to true. */
  showLabels?: boolean;
  /** Show the share of the first stage. Defaults to true. */
  showPercentage?: boolean;
  /** Show the stage values. Defaults to true. */
  showValues?: boolean;
  /** Delay between stage entrances in seconds. Defaults to 0.12; 0 under reduced motion. */
  staggerDelay?: number;
}

const HALO_STEP = 0.18;

const GROUPED_JUSTIFY = {
  center: "justify-center",
  end: "justify-end",
  start: "justify-start",
} as const;

const GROUPED_ITEMS = {
  center: "items-center",
  end: "items-end",
  start: "items-start",
} as const;

/** Share of the first stage, from 0 to 1, per stage. */
export function funnelShares(
  data: readonly Pick<FunnelStage, "value">[],
): number[] {
  const first = data[0]?.value ?? 0;
  return data.map((stage) => (first > 0 ? stage.value / first : 0));
}

interface StageGeometry {
  endThickness: number;
  index: number;
  startThickness: number;
  u0: number;
  u1: number;
}

function stagePath(
  g: StageGeometry,
  factor: number,
  center: number,
  edges: "curved" | "straight",
  horizontal: boolean,
) {
  const a = (g.startThickness * factor) / 2;
  const b = (g.endThickness * factor) / 2;
  const p = (u: number, v: number) => (horizontal ? `${u},${v}` : `${v},${u}`);
  const { u0, u1 } = g;
  if (edges === "straight") {
    return `M${p(u0, center - a)}L${p(u1, center - b)}L${p(u1, center + b)}L${p(u0, center + a)}Z`;
  }
  const um = (u0 + u1) / 2;
  return (
    `M${p(u0, center - a)}C${p(um, center - a)} ${p(um, center - b)} ${p(u1, center - b)}` +
    `L${p(u1, center + b)}C${p(um, center + b)} ${p(um, center + a)} ${p(u0, center + a)}Z`
  );
}

/**
 * A funnel: how a quantity drops between the ordered stages of a flow (visits, sign-ups, purchases). Each stage is as
 * thick as its value, wrapped in soft halo rings, with its share of the first stage and its value in the chart locale.
 */
export function FunnelChart({ messages, ...props }: FunnelChartProps) {
  return (
    <ChartMessagesProvider messages={messages}>
      <FunnelChartPlot {...props} />
    </ChartMessagesProvider>
  );
}

function FunnelChartPlot({
  data,
  orientation = "horizontal",
  color = "chart-1",
  layers = 3,
  edges = "curved",
  gap = 4,
  staggerDelay = 0.12,
  animate = true,
  showPercentage = true,
  showValues = true,
  showLabels = true,
  formatPercentage,
  labelLayout = "spread",
  labelOrientation,
  labelAlign = "center",
  hoveredIndex,
  onHoverChange,
  grid = false,
  pattern,
  fill: fillProp,
  children,
  margin: marginProp,
  height,
  aspectRatio,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  valueFormat,
  formatValue,
  locale,
  ...props
}: Omit<FunnelChartProps, "messages">) {
  const chartId = useChartId("funnel");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [, setOverlay] = React.useState<HTMLDivElement | null>(null);
  const messages = useFlowChartMessages();
  const format = useChartFormat({ formatValue, locale, valueFormat });
  const motion = useChartMotion();
  const reducedMotion = useHydrationSafeReducedMotion();
  const horizontal = orientation === "horizontal";
  const ratioText = aspectRatio ?? (horizontal ? "2 / 1" : "4 / 3");
  const { width, height: measuredHeight } = useChartDimensions(containerRef, {
    aspectRatio: parseAspectRatio(ratioText),
    height,
  });

  const shares = funnelShares(data);
  const percentFormatter = React.useMemo(
    () =>
      new Intl.NumberFormat(format.locale, {
        maximumFractionDigits: 0,
        style: "percent",
      }),
    [format.locale],
  );
  const percentText = (index: number) =>
    formatPercentage
      ? formatPercentage(shares[index] * 100)
      : percentFormatter.format(shares[index]);
  const valueText = (index: number) =>
    data[index].displayValue ?? format.value(data[index].value);

  const stackDirection =
    labelOrientation ?? (horizontal ? "vertical" : "horizontal");
  const anyLabel = showLabels || showValues || showPercentage;
  // Bands reserved for labels, along the cross axis.
  let crossBefore = 0;
  let crossAfter = 0;
  if (anyLabel) {
    if (horizontal) {
      if (labelLayout === "spread") {
        crossBefore = showPercentage ? 28 : 0;
        if (showLabels && showValues) {
          crossAfter = 40;
        } else if (showLabels || showValues) {
          crossAfter = 22;
        }
      } else {
        const lines =
          stackDirection === "vertical"
            ? [showLabels, showValues, showPercentage].filter(Boolean).length
            : 1;
        crossAfter = 8 + lines * 18;
      }
    } else {
      const nameWidth = showLabels
        ? Math.min(
            180,
            Math.max(...data.map((s) => estimateLabelWidth(s.label)), 0) + 16,
          )
        : 0;
      const figureWidth = showValues || showPercentage ? 104 : 0;
      if (labelLayout === "spread") {
        crossBefore = nameWidth;
        crossAfter = figureWidth;
      } else if (labelAlign === "start") {
        crossBefore = nameWidth + figureWidth;
      } else if (labelAlign === "end") {
        crossAfter = nameWidth + figureWidth;
      }
    }
  }
  const margin: ChartMargin = {
    bottom: marginProp?.bottom ?? 4,
    left: marginProp?.left ?? 4,
    right: marginProp?.right ?? 4,
    top: marginProp?.top ?? 4,
  };
  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const innerHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);
  const flowSize = horizontal ? innerWidth : innerHeight;
  const count = data.length;
  const segment = count
    ? Math.max(0, (flowSize - gap * (count - 1)) / count)
    : 0;
  const wrapLabels =
    horizontal &&
    showLabels &&
    labelLayout === "spread" &&
    data.some(({ label }) => estimateLabelWidth(label) + 4 > segment);
  if (wrapLabels) {
    crossAfter += 16;
  }
  const crossSize = Math.max(
    0,
    (horizontal ? innerHeight : innerWidth) - crossBefore - crossAfter,
  );
  const center = crossBefore + crossSize / 2;
  const maxValue = Math.max(0, ...data.map((s) => s.value));
  const ringCount = Math.max(1, Math.round(layers));
  const maxThickness = crossSize / (1 + (ringCount - 1) * HALO_STEP);
  const thickness = data.map((s) =>
    maxValue > 0
      ? Math.max(2, (Math.max(0, s.value) / maxValue) * maxThickness)
      : 2,
  );
  const stages: StageGeometry[] = data.map((_, i) => ({
    endThickness: thickness[i + 1] ?? thickness[i],
    index: i,
    startThickness: thickness[i],
    u0: i * (segment + gap),
    u1: i * (segment + gap) + segment,
  }));

  const [innerActive, setInnerActive] = React.useState<number | null>(null);
  const active = hoveredIndex === undefined ? innerActive : hoveredIndex;
  const setActive = (index: number | null) => {
    if (hoveredIndex === undefined) {
      setInnerActive(index);
    }
    onHoverChange?.(index);
  };
  const onPlotKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndexForKey(
      event.key,
      active,
      count,
      horizontal ? "horizontal" : "vertical",
    );
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActive(next);
  };

  const still = motion.reduced || reducedMotion || !animate;
  const delay = still ? 0 : staggerDelay;
  let gridConfig: FunnelGridConfig | null = null;
  if (grid === true) {
    gridConfig = {};
  } else if (grid !== false) {
    gridConfig = grid;
  }
  const crossEnd = crossBefore + crossSize;

  const toBox = (
    u0: number,
    u1: number,
    v0: number,
    v1: number,
  ): React.CSSProperties =>
    horizontal
      ? {
          height: v1 - v0,
          left: margin.left + u0,
          top: margin.top + v0,
          width: u1 - u0,
        }
      : {
          height: u1 - u0,
          left: margin.left + v0,
          top: margin.top + u0,
          width: v1 - v0,
        };

  const badge = (i: number) => (
    <span className="rounded-full border border-border bg-card px-1.5 py-0.5 font-medium text-foreground tabular-nums">
      {percentText(i)}
    </span>
  );

  const labels = anyLabel
    ? stages.map((g) => {
        const i = g.index;
        const dim = active !== null && active !== i ? "opacity-40" : undefined;
        const common = cn(
          "pointer-events-none absolute flex text-xs transition-opacity duration-200 ease-out",
          dim,
        );
        const name = showLabels ? (
          <span
            className={cn(
              "text-muted-foreground",
              wrapLabels
                ? "wrap-anywhere line-clamp-2 max-w-full text-balance"
                : "truncate",
            )}
          >
            {data[i].label}
          </span>
        ) : null;
        const value = showValues ? (
          <span className="font-medium text-foreground tabular-nums">
            {valueText(i)}
          </span>
        ) : null;
        if (labelLayout === "spread") {
          if (horizontal) {
            return (
              <React.Fragment key={i}>
                {showPercentage ? (
                  <div
                    className={cn(common, "items-center justify-center")}
                    style={{ ...toBox(g.u0, g.u1, FUNNEL_START, crossBefore) }}
                  >
                    {badge(i)}
                  </div>
                ) : null}
                {showLabels || showValues ? (
                  <div
                    className={cn(
                      common,
                      "flex-col items-center justify-center gap-0.5 text-center",
                      wrapLabels && "justify-start pt-1",
                    )}
                    style={{
                      ...toBox(g.u0, g.u1, crossEnd, crossEnd + crossAfter),
                    }}
                  >
                    {value}
                    {name}
                  </div>
                ) : null}
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={i}>
              {showLabels ? (
                <div
                  className={cn(common, "items-center justify-end pe-3")}
                  style={{ ...toBox(g.u0, g.u1, FUNNEL_START, crossBefore) }}
                >
                  {name}
                </div>
              ) : null}
              {showValues || showPercentage ? (
                <div
                  className={cn(common, "items-center gap-2 ps-3")}
                  style={{
                    ...toBox(g.u0, g.u1, crossEnd, crossEnd + crossAfter),
                  }}
                >
                  {value}
                  {showPercentage ? badge(i) : null}
                </div>
              ) : null}
            </React.Fragment>
          );
        }
        // Grouped.
        let box = toBox(g.u0, g.u1, crossBefore, crossEnd);
        if (horizontal || labelAlign === "end") {
          box = toBox(g.u0, g.u1, crossEnd, crossEnd + crossAfter);
        } else if (labelAlign === "start") {
          box = toBox(g.u0, g.u1, FUNNEL_START, crossBefore);
        }
        const justify = GROUPED_JUSTIFY[labelAlign];
        const items = GROUPED_ITEMS[labelAlign];
        const overShape = !horizontal && labelAlign === "center";
        return (
          <div
            key={i}
            className={cn(
              common,
              "px-2",
              stackDirection === "vertical"
                ? cn("flex-col justify-center gap-0.5", items)
                : cn("items-center gap-2", justify),
            )}
            style={{ ...box }}
          >
            <span
              className={cn(
                "flex gap-x-2 gap-y-0.5",
                stackDirection === "vertical"
                  ? cn("flex-col", items)
                  : "items-center",
                overShape &&
                  "rounded-md border border-border bg-card px-2 py-1",
              )}
            >
              {name}
              {value}
              {showPercentage ? badge(i) : null}
            </span>
          </div>
        );
      })
    : null;

  const svg = (
    <g
      transform={`translate(${margin.left},${margin.top})`}
      {...chartPointerExit(interactive ? () => setActive(null) : undefined)}
    >
      <defs>
        {data.map((stage, i) =>
          stage.gradient ? (
            <linearGradient
              // biome-ignore lint/suspicious/noArrayIndexKey: stages are positional and may share a label.
              key={`g-${i}`}
              id={`${chartId}-gradient-${i}`}
              gradientUnits="userSpaceOnUse"
              x1={horizontal ? stages[i].u0 : 0}
              x2={horizontal ? stages[i].u1 : 0}
              y1={horizontal ? 0 : stages[i].u0}
              y2={horizontal ? 0 : stages[i].u1}
            >
              <stop offset="0" stopColor={chartColorVar(stage.gradient[0])} />
              <stop offset="1" stopColor={chartColorVar(stage.gradient[1])} />
            </linearGradient>
          ) : null,
        )}
        {data.map((stage, i) =>
          (stage.pattern ?? pattern) ? (
            <ChartPattern
              // biome-ignore lint/suspicious/noArrayIndexKey: stages are positional and may share a label.
              key={`p-${i}`}
              id={`${chartId}-pattern-${i}`}
              preset={stage.pattern ?? pattern}
              color="foreground"
              opacity={0.3}
            />
          ) : null,
        )}
      </defs>
      {gridConfig ? (
        <g data-slot="funnel-grid" pointerEvents="none">
          {(gridConfig.bands ?? true)
            ? stages.map((g) =>
                g.index % 2 === 1 ? null : (
                  <rect
                    key={`band-${g.index}`}
                    {...(horizontal
                      ? {
                          height: crossSize,
                          width: g.u1 - g.u0 + gap,
                          x: g.u0 - gap / 2,
                          y: crossBefore,
                        }
                      : {
                          height: g.u1 - g.u0 + gap,
                          width: crossSize,
                          x: crossBefore,
                          y: g.u0 - gap / 2,
                        })}
                    fill={chartColorAlpha(gridConfig.bandColor ?? "muted", 0.6)}
                  />
                ),
              )
            : null}
          {(gridConfig.lines ?? true)
            ? stages.slice(1).map((g) => {
                const u = g.u0 - gap / 2;
                return (
                  <line
                    key={`line-${g.index}`}
                    {...(horizontal
                      ? { x1: u, x2: u, y1: crossBefore, y2: crossEnd }
                      : { x1: crossBefore, x2: crossEnd, y1: u, y2: u })}
                    stroke={
                      gridConfig.lineColor
                        ? chartColorVar(gridConfig.lineColor)
                        : CHART_CHROME.grid
                    }
                    strokeOpacity={gridConfig.lineOpacity ?? 1}
                    strokeWidth={gridConfig.lineWidth ?? 1}
                    strokeDasharray="4 4"
                  />
                );
              })
            : null}
        </g>
      ) : null}
      {stages.map((g) => {
        const i = g.index;
        const stage = data[i];
        const role = stage.color ?? color;
        const gradient = stage.gradient
          ? `url(#${chartId}-gradient-${i})`
          : null;
        const hasPattern = Boolean(stage.pattern ?? pattern);
        const stageFill = stage.fill ?? fillProp;
        const isActive = active === i;
        const dimmed = active !== null && !isActive;
        return (
          <m.g
            key={`${stage.label}-${i}`}
            data-series={stage.label}
            data-slot="funnel-stage"
            initial={
              still
                ? false
                : { opacity: 0, [horizontal ? "scaleY" : "scaleX"]: 0.95 }
            }
            animate={{
              opacity: dimmed ? 0.4 : 1,
              [horizontal ? "scaleY" : "scaleX"]: 1,
            }}
            transition={{
              default: {
                delay: cappedStagger(i, delay),
                duration: motion.reveal.duration,
                ease: motion.reveal.ease,
              },
              opacity: { duration: motion.hover.duration },
            }}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            onPointerEnter={interactive ? () => setActive(i) : undefined}
          >
            {Array.from({ length: ringCount }, (_, j) => ringCount - 1 - j).map(
              (ring) => {
                const alpha = ring === 0 ? 1 : 0.3 / ring;
                const ringD = stagePath(
                  g,
                  1 + ring * HALO_STEP,
                  center,
                  edges,
                  horizontal,
                );
                // A see-through stage fill (pattern, dither) must not show the halos behind it: cut the stage out.
                const cut = ring > 0 && stageFill !== undefined;
                const d = cut
                  ? `${ringD}${stagePath(g, 1, center, edges, horizontal)}`
                  : ringD;
                return (
                  <path
                    key={ring}
                    fillRule={cut ? "evenodd" : undefined}
                    data-mark={ring === 0 ? "stage" : "stage-halo"}
                    data-index={ring === 0 ? i : undefined}
                    data-value={ring === 0 ? stage.value : undefined}
                    data-percent={ring === 0 ? shares[i] * 100 : undefined}
                    d={d}
                    fill={
                      (ring === 0 ? stageFill : undefined) ??
                      gradient ??
                      (ring === 0
                        ? chartColorVar(role)
                        : chartColorAlpha(role, alpha))
                    }
                    fillOpacity={gradient && ring > 0 ? alpha : undefined}
                  />
                );
              },
            )}
            {hasPattern ? (
              <path
                d={stagePath(g, 1, center, edges, horizontal)}
                fill={`url(#${chartId}-pattern-${i})`}
              />
            ) : null}
            {isActive ? (
              <path
                data-slot="funnel-active-stage"
                d={stagePath(g, 1, center, edges, horizontal)}
                fill="none"
                stroke={CHART_CHROME.foreground}
                strokeWidth={1.5}
              />
            ) : null}
          </m.g>
        );
      })}
      {children}
    </g>
  );

  return (
    <FlowChartFrame
      {...props}
      name="funnel-chart"
      status={status}
      onRetry={onRetry}
      loadingLabel={loadingLabel}
      skeleton={horizontal ? "block" : "bars"}
      summary={summary}
      interactive={interactive}
      hasItems={count > 0}
      keyboardHint={messages.funnelKeyboardHint}
      announcement={
        active !== null && data[active]
          ? messages.funnelStage(
              data[active].label,
              valueText(active),
              percentText(active),
            )
          : ""
      }
      onPlotKeyDown={onPlotKeyDown}
      onPlotBlur={() => setActive(null)}
      containerRef={containerRef}
      onOverlay={setOverlay}
      sizeStyle={height === undefined ? { aspectRatio: ratioText } : { height }}
      width={width}
      height={measuredHeight}
      svg={svg}
      html={labels}
    />
  );
}

export default FunnelChart;
