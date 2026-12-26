"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  chartColorVar,
  sequentialColor,
  useChartFormat,
  useChartId,
  withChartRole,
} from "@repo/smoothui/components/chart";
import {
  useFlowChartMessages,
  useFlowTooltipClassName,
  useRetained,
} from "@repo/smoothui/components/flow-chart";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { HEATMAP_SEPARATOR_MARK, rowOpacityAt } from "./heatmap-calendar";
import {
  type HeatmapCellGeometry,
  type HeatmapLevelStyles,
  useHeatmap,
  useOptionalHeatmap,
} from "./heatmap-chart";

const FULL_OPACITY = 1;
const NO_SCALE = 1;

/* ---------------------------------------------------------------- cells */

export interface HeatmapCellsProps {
  /** Scale of the active cell. Defaults to 1. */
  activeScale?: number;
  className?: string;
  /** Corner radius of each cell. Defaults to 2. */
  cornerRadius?: number;
  /** Opacity of the other cells while one cell or legend level is active. Defaults to 0.3. */
  inactiveOpacity?: number;
  /** Scale of the other cells while one is active. Defaults to 1. */
  inactiveScale?: number;
  /** Pointer hover and dimming. Defaults to true. */
  interactive?: boolean;
  /** Opacity per display row (0 is the top row), or one value for every row. Defaults to 1. */
  rowOpacity?: number | number[];
}

function HeatmapCellsImpl({
  cornerRadius = 2,
  inactiveOpacity = 0.3,
  inactiveScale = 1,
  activeScale = 1,
  rowOpacity = 1,
  interactive = true,
  className,
}: HeatmapCellsProps) {
  const chart = useHeatmap();
  const {
    cells,
    cellSize,
    active,
    hoveredLevel,
    revealProgress,
    enterStaggerScale,
    columns,
    motion: m,
  } = chart;
  const dims =
    inactiveOpacity !== 1 || inactiveScale !== 1 || activeScale !== 1;
  const spread = Math.min(0.9, Math.max(0, 0.65 * enterStaggerScale));
  const lastColumn = Math.max(1, columns.length - 1);
  const pointer = interactive && chart.interactive;

  return (
    <g data-slot="heatmap-cells" className={className}>
      {cells.map((cell) => {
        const start = (cell.column / lastColumn) * spread;
        const reveal = Math.min(
          1,
          Math.max(0, (revealProgress - start) / (1 - spread || 1)),
        );
        const isActive = active?.key === cell.key;
        const emphasised =
          hoveredLevel === null
            ? active === null || isActive
            : cell.level === hoveredLevel;
        const engaged = hoveredLevel !== null || active !== null;
        const dimOpacity = dims && engaged && !emphasised ? inactiveOpacity : 1;
        let scale = 1;
        if (dims && engaged) {
          scale = isActive ? activeScale : 1;
          if (!emphasised) {
            scale = inactiveScale;
          }
        }
        const pattern = chart.patternForLevel(cell.level);
        const cx = cell.x + cellSize / 2;
        const cy = cell.y + cellSize / 2;
        return (
          <g
            key={cell.key}
            opacity={reveal * rowOpacityAt(rowOpacity, cell.row) * dimOpacity}
            transform={
              scale === 1
                ? undefined
                : `translate(${cx},${cy}) scale(${scale}) translate(${-cx},${-cy})`
            }
            style={{ transition: `opacity ${m.hover.duration}s` }}
            onPointerEnter={pointer ? () => chart.setActive(cell) : undefined}
          >
            <rect
              data-mark="cell"
              data-level={cell.level}
              data-row={cell.row}
              data-column={cell.column}
              data-value={cell.value ?? ""}
              x={cell.x}
              y={cell.y}
              width={cellSize}
              height={cellSize}
              rx={cornerRadius}
              fill={
                chart.cellFillForLevel?.(cell.level) ??
                chart.fillForLevel(cell.level)
              }
            />
            {pattern ? (
              <rect
                x={cell.x}
                y={cell.y}
                width={cellSize}
                height={cellSize}
                rx={cornerRadius}
                fill={pattern}
              />
            ) : null}
            {isActive ? (
              <rect
                data-slot="heatmap-active-cell"
                x={cell.x - 1}
                y={cell.y - 1}
                width={cellSize + 2}
                height={cellSize + 2}
                rx={cornerRadius + 1}
                fill="none"
                stroke={CHART_CHROME.foreground}
                strokeWidth={1.5}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** The cells of a HeatmapChart, coloured by level, with the column sweep and hover dimming. */
export const HeatmapCells = withChartRole(HeatmapCellsImpl, {});

/* ---------------------------------------------------------------- axes */

export interface HeatmapXAxisProps {
  className?: string;
  /** In a grid, show every Nth column label. Defaults to 1. */
  every?: number;
  /** Month format of a calendar. Defaults to the short month name in the chart locale. */
  monthFormat?: Intl.DateTimeFormatOptions;
}

function HeatmapXAxisImpl({
  monthFormat,
  every = 1,
  className,
}: HeatmapXAxisProps) {
  const chart = useHeatmap();
  const { columns, columnX, cellSize, mode, format } = chart;
  const monthKey = JSON.stringify(monthFormat ?? null);
  const formatter = React.useMemo(
    () =>
      new Intl.DateTimeFormat(
        format.locale,
        monthKey === "null" ? { month: "short" } : JSON.parse(monthKey),
      ),
    [format.locale, monthKey],
  );
  const labels: { x: number; text: string; anchor: "start" | "middle" }[] = [];
  if (mode === "calendar") {
    let previousMonth: number | null = null;
    let nextLabelX = Number.NEGATIVE_INFINITY;
    columns.forEach((column, i) => {
      const dates = column.bins
        .map((b) => b.date)
        .filter((d): d is Date => d instanceof Date);
      const [first] = dates.sort((a, b) => a.getTime() - b.getTime());
      if (!first) {
        return;
      }
      const month = first.getFullYear() * 12 + first.getMonth();
      if (month !== previousMonth && columnX(i) >= nextLabelX) {
        const text = formatter.format(first);
        labels.push({
          anchor: "start",
          text,
          x: columnX(i),
        });
        // A three-column gap can shrink to only a few pixels on a phone.
        nextLabelX = columnX(i) + text.length * 7 + 8;
      }
      previousMonth = month;
    });
  } else {
    columns.forEach((column, i) => {
      if (i % Math.max(1, every) !== 0) {
        return;
      }
      labels.push({
        anchor: "middle",
        text: column.label ?? String(i + 1),
        x: columnX(i) + cellSize / 2,
      });
    });
  }
  return (
    <g
      data-slot="heatmap-x-axis"
      className={cn("text-xs tabular-nums", className)}
    >
      {labels.map((label) => (
        <text
          key={`${label.x}-${label.text}`}
          x={label.x}
          y={-6}
          textAnchor={label.anchor}
          fill={CHART_CHROME.label}
        >
          {label.text}
        </text>
      ))}
    </g>
  );
}

/** Month labels along the top of a calendar, or column labels of a grid. */
export const HeatmapXAxis = withChartRole(HeatmapXAxisImpl, { axis: "x" });

export interface HeatmapYAxisProps {
  className?: string;
  /** Weekday as its short name or its first letter. Defaults to `full`. */
  labelFormat?: "full" | "initial";
  /** Per-row label opacity; pass the same value as `HeatmapCells`. */
  rowOpacity?: number | number[];
  /** Which rows get a label. Defaults to `odd` in a calendar and `all` in a grid. */
  tickFilter?: "all" | "odd" | "even";
}

function HeatmapYAxisImpl({
  tickFilter,
  labelFormat = "full",
  rowOpacity,
  className,
}: HeatmapYAxisProps) {
  const chart = useHeatmap();
  const filter = tickFilter ?? (chart.mode === "calendar" ? "odd" : "all");
  return (
    <g data-slot="heatmap-y-axis" className={cn("text-xs", className)}>
      {chart.rowLabels.map((label, row) => {
        if (filter === "odd" && row % 2 === 0) {
          return null;
        }
        if (filter === "even" && row % 2 === 1) {
          return null;
        }
        const text =
          labelFormat === "initial"
            ? label.charAt(0).toLocaleUpperCase(chart.format.locale)
            : label;
        return (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional and labels may repeat.
            key={row}
            x={-8}
            y={chart.rowY(row) + chart.cellSize / 2}
            textAnchor="end"
            dominantBaseline="central"
            fill={CHART_CHROME.label}
            opacity={rowOpacityAt(rowOpacity, row)}
          >
            {text}
          </text>
        );
      })}
    </g>
  );
}

/** Weekday labels down the left of a calendar (they follow `weekStartDay`), or row labels of a grid. */
export const HeatmapYAxis = withChartRole(HeatmapYAxisImpl, { axis: "y" });

/* ---------------------------------------------------------------- separator */

export interface HeatmapSeparatorProps {
  /** Columns per group when `groupBy="every"`. */
  every?: number;
  /** A vertical fade of the line: opacity at the top, middle and bottom. */
  gradient?: { fromOpacity?: number; viaOpacity?: number; toOpacity?: number };
  /** Group by a fixed number of columns or by calendar quarter. Defaults to `every`. */
  groupBy?: "every" | "quarter";
  labelClassName?: string;
  /** Distance below the line top for quarter labels. Defaults to 0. */
  labelOffset?: number;
  /** Draw quarter labels at group starts. Defaults to false. */
  showLabels?: boolean;
  /** Horizontal gap between groups in pixels. Defaults to 0. */
  spacing?: number;
  /** Distance from the top of the chart to the line start. Defaults to the top of the cells. */
  startOffset?: number;
  /** Role of the line. Defaults to the border role. */
  stroke?: ChartColor;
  /** Dash pattern when `strokeStyle="dashed"`. Defaults to `"4 4"`. */
  strokeDasharray?: string;
  strokeOpacity?: number;
  strokeStyle?: "solid" | "dashed";
  strokeWidth?: number;
}

function HeatmapSeparatorImpl({
  startOffset,
  labelOffset = 0,
  showLabels = false,
  labelClassName,
  stroke,
  strokeStyle = "solid",
  strokeDasharray = "4 4",
  strokeWidth = 1,
  strokeOpacity = 1,
  gradient,
}: HeatmapSeparatorProps) {
  const chart = useHeatmap();
  const id = useChartId("heatmap-separator");
  const {
    columnGroups,
    columns,
    columnX,
    gap,
    margin,
    rows,
    rowY,
    cellSize,
    messages,
  } = chart;
  const paint = stroke ? chartColorVar(stroke) : CHART_CHROME.grid;
  const y1 = startOffset === undefined ? 0 : startOffset - margin.top;
  const y2 = rowY(rows - 1) + cellSize;
  const starts = columnGroups
    .map((group, i) => (i === 0 || group !== columnGroups[i - 1] ? i : -1))
    .filter((i) => i >= 0);
  return (
    <g data-slot="heatmap-separator" pointerEvents="none">
      {gradient ? (
        <defs>
          <linearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            x1={0}
            x2={0}
            y1={y1}
            y2={y2}
          >
            <stop
              offset="0"
              stopColor={paint}
              stopOpacity={(gradient.fromOpacity ?? 0) * strokeOpacity}
            />
            <stop
              offset="0.5"
              stopColor={paint}
              stopOpacity={(gradient.viaOpacity ?? 1) * strokeOpacity}
            />
            <stop
              offset="1"
              stopColor={paint}
              stopOpacity={(gradient.toOpacity ?? 0) * strokeOpacity}
            />
          </linearGradient>
        </defs>
      ) : null}
      {starts.slice(1).map((i) => {
        const x = (columnX(i - 1) + cellSize + columnX(i)) / 2;
        return (
          <line
            key={i}
            data-mark="separator"
            x1={x}
            x2={x}
            y1={y1}
            y2={y2}
            stroke={gradient ? `url(#${id})` : paint}
            strokeOpacity={gradient ? undefined : strokeOpacity}
            strokeWidth={strokeWidth}
            strokeDasharray={
              strokeStyle === "dashed" ? strokeDasharray : undefined
            }
          />
        );
      })}
      {showLabels
        ? starts.map((i) => {
            const date = columns[i]?.bins.find((b) => b.date)?.date;
            if (!date) {
              return null;
            }
            return (
              <text
                key={`q-${i}`}
                x={columnX(i) + (i === 0 ? 0 : gap)}
                y={y1 + labelOffset - 6}
                className={cn("text-xs", labelClassName)}
                fill={CHART_CHROME.label}
              >
                {messages.heatmapQuarter(Math.floor(date.getMonth() / 3) + 1)}
              </text>
            );
          })
        : null}
    </g>
  );
}

/** Vertical lines between column groups (every N columns or each quarter), with optional quarter labels. */
export const HeatmapSeparator = Object.assign(
  withChartRole(HeatmapSeparatorImpl, {}),
  {
    [HEATMAP_SEPARATOR_MARK]: true,
  },
);

/* ---------------------------------------------------------------- tooltip */

export interface HeatmapTooltipProps {
  className?: string;
  /** How softly the panel follows the cell; 0 snaps. Defaults to 20. */
  damping?: number;
  /** Replaces the value line: gets the cell value and date. */
  formatLabel?: (
    count: number | null,
    date: Date | undefined,
    cell: HeatmapCellGeometry,
  ) => string;
  /** Grace period before hiding when the pointer leaves a cell, in ms. Defaults to 120. */
  hideDelay?: number;
  /** No fade and no follow motion. Defaults to false. */
  instant?: boolean;
  /** Delay before the first show, in ms. Defaults to 0. */
  showDelay?: number;
}

function HeatmapTooltipImpl({
  formatLabel,
  showDelay = 0,
  hideDelay = 120,
  instant = false,
  damping = 20,
  className,
}: HeatmapTooltipProps) {
  const chart = useHeatmap();
  const panelClassName = useFlowTooltipClassName(className);
  const [ready, setReady] = React.useState(showDelay <= 0);
  const hasActive = chart.active !== null;
  if (showDelay > 0 && !hasActive && ready) {
    setReady(false);
  }
  React.useEffect(() => {
    if (showDelay <= 0 || !hasActive) {
      return;
    }
    const timer = setTimeout(() => setReady(true), showDelay);
    return () => clearTimeout(timer);
  }, [hasActive, showDelay]);
  const cell = useRetained(chart.active, hideDelay);
  const reducedMotion = useReducedMotion() === true;
  if (!chart.overlay) {
    return null;
  }
  const visible = cell !== null && (ready || showDelay <= 0);
  const still =
    instant || damping === 0 || chart.motion.reduced || reducedMotion;
  const transition = still
    ? { duration: 0 }
    : {
        duration: chart.motion.tooltip.duration,
        ease: chart.motion.tooltip.ease,
      };
  const below = cell ? cell.y < 48 : false;
  const left = cell ? chart.margin.left + cell.x + chart.cellSize / 2 : 0;
  const top = cell
    ? chart.margin.top + (below ? cell.y + chart.cellSize + 8 : cell.y - 8)
    : 0;
  return createPortal(
    <AnimatePresence>
      {visible && cell ? (
        <motion.div
          key="heatmap-tooltip"
          data-slot="heatmap-tooltip"
          aria-hidden="true"
          initial={{ opacity: still ? 1 : 0, x: left, y: top }}
          animate={{ opacity: 1, x: left, y: top }}
          exit={{
            opacity: 0,
            transition: still ? { duration: 0 } : transition,
          }}
          transition={transition}
          className={cn(
            panelClassName,
            "-translate-x-1/2 whitespace-nowrap",
            !below && "-translate-y-full",
          )}
        >
          <p className="mb-1 font-medium text-muted-foreground">{cell.label}</p>
          <p className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-sm"
              style={{ backgroundColor: chart.fillForLevel(cell.level) }}
            />
            <span className="font-medium tabular-nums">
              {formatLabel
                ? formatLabel(cell.value, cell.date, cell)
                : chart.valueText(cell.value)}
            </span>
            <span className="ms-auto ps-3 text-muted-foreground">
              {chart.levelText(cell.level)}
            </span>
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    chart.overlay,
  );
}

/** The value, date and level of the cell under the pointer or the keyboard. */
export const HeatmapTooltip = withChartRole(HeatmapTooltipImpl, {});

/* ---------------------------------------------------------------- legend */

export interface HeatmapLegendProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  activeScale?: number;
  /** Horizontal alignment. Defaults to `end`. */
  align?: "start" | "center" | "end";
  /** Swatch size in pixels. Defaults to 11. */
  cellSize?: number;
  /** Sequential base role, for a legend outside the chart. Defaults to `chart-1`. */
  color?: ChartColor;
  cornerRadius?: number;
  /** Gap between swatches in pixels. Defaults to 2. */
  gap?: number;
  /** Width of the gradient bar in swatch units. Defaults to 5. */
  gradientSpan?: number;
  /** Opacity of the other swatches while a level is active. Defaults to 0.3. */
  inactiveOpacity?: number;
  inactiveScale?: number;
  /** Hovering a swatch dims the other levels of the chart. Defaults to true inside a chart. */
  interactive?: boolean;
  labelClassName?: string;
  /** Label before the swatches. Defaults to the default "Less". */
  lessLabel?: string;
  /** Level styles, for a legend outside the chart. Inside a chart it reads the chart's. */
  levelStyles?: HeatmapLevelStyles;
  /** Activity levels, for a legend outside the chart. Defaults to 4. */
  levels?: number;
  /** Label after the swatches. Defaults to the default "More". */
  moreLabel?: string;
  /** Discrete swatches or one continuous bar. Defaults to `swatches`. */
  variant?: "swatches" | "gradient";
}

function HeatmapLegendImpl({
  lessLabel,
  moreLabel,
  cellSize = 11,
  gap = 2,
  cornerRadius = 2,
  variant = "swatches",
  gradientSpan = 5,
  labelClassName,
  align = "end",
  levelStyles: stylesProp,
  levels: levelsProp,
  color = "chart-1",
  inactiveOpacity = 0.3,
  inactiveScale = 1,
  activeScale = 1,
  interactive,
  className,
  ...props
}: HeatmapLegendProps) {
  const chart = useOptionalHeatmap();
  const messages = useFlowChartMessages();
  const format = useChartFormat();
  const id = useChartId("heatmap-legend");
  const levels = chart?.levels ?? Math.max(1, Math.round(levelsProp ?? 4));
  const styles = stylesProp ?? undefined;
  const fillFor = (level: number) => {
    if (chart && !stylesProp) {
      return chart.fillForLevel(level);
    }
    const style = styles?.[level];
    if (style?.color) {
      return chartColorVar(style.color);
    }
    return level <= 0
      ? CHART_CHROME.track
      : sequentialColor(level / levels, color);
  };
  const thresholds = chart?.thresholds ?? [];
  const valueText = chart?.format.value ?? format.value;
  const rangeText = (level: number) => {
    if (level === 0 || !thresholds.length) {
      return "";
    }
    const low = level === 1 ? null : thresholds[level - 2];
    const high = level - 1 < thresholds.length ? thresholds[level - 1] : null;
    if (low === null && high !== null) {
      return ` (< ${valueText(high)})`;
    }
    if (high === null && low !== null) {
      return ` (≥ ${valueText(low)})`;
    }
    if (low !== null && high !== null) {
      return ` (${valueText(low)}–${valueText(high)})`;
    }
    return "";
  };
  const live = (interactive ?? true) && chart !== null;
  const hovered =
    chart?.hoveredLevel ?? (chart?.active ? chart.active.level : null);
  const all = Array.from({ length: levels + 1 }, (_, level) => level);
  const labelClass = cn("text-muted-foreground text-xs", labelClassName);

  return (
    <div
      {...props}
      data-slot="heatmap-legend"
      className={cn(
        "flex items-center gap-2",
        align === "start" && "justify-start",
        align === "center" && "justify-center",
        align === "end" && "justify-end",
        className,
      )}
    >
      <span className={labelClass} aria-hidden="true">
        {lessLabel ?? messages.heatmapLess}
      </span>
      {variant === "gradient" ? (
        <span
          role="img"
          aria-label={`${messages.heatmapLegend}: ${lessLabel ?? messages.heatmapLess} – ${moreLabel ?? messages.heatmapMore}`}
          className="block rounded-sm"
          style={{
            backgroundImage: `linear-gradient(to right, ${all.map(fillFor).join(", ")})`,
            height: cellSize,
            width: cellSize * gradientSpan,
          }}
        />
      ) : (
        <ul
          aria-label={messages.heatmapLegend}
          className="flex items-center"
          style={{ gap }}
        >
          {all.map((level) => {
            const style = (stylesProp ?? undefined)?.[level];
            const pattern = style?.fillMode === "pattern";
            const engaged = hovered !== null;
            const isActive = hovered === level;
            let scale = 1;
            if (engaged) {
              scale = isActive ? activeScale : inactiveScale;
            }
            const chartPattern =
              chart && !stylesProp ? chart.patternForLevel(level) : null;
            return (
              <li
                key={level}
                data-mark="legend-level"
                data-level={level}
                aria-label={`${messages.heatmapLevel(level, levels)}${rangeText(level)}`}
                title={`${messages.heatmapLevel(level, levels)}${rangeText(level)}`}
                onPointerEnter={
                  live ? () => chart?.setHoveredLevel(level) : undefined
                }
                onPointerLeave={
                  live ? () => chart?.setHoveredLevel(null) : undefined
                }
                style={{
                  opacity:
                    engaged && !isActive ? inactiveOpacity : FULL_OPACITY,
                  transform: scale === NO_SCALE ? undefined : `scale(${scale})`,
                  transition: chart
                    ? `opacity ${chart.motion.hover.duration}s`
                    : undefined,
                }}
              >
                <svg
                  width={cellSize}
                  height={cellSize}
                  aria-hidden="true"
                  className="block"
                >
                  {pattern ? (
                    <defs>
                      <ChartPattern
                        id={`${id}-${level}`}
                        preset={style?.pattern ?? "diagonal-up"}
                        color={style?.patternColor ?? "foreground"}
                        opacity={0.35}
                      />
                    </defs>
                  ) : null}
                  <rect
                    width={cellSize}
                    height={cellSize}
                    rx={cornerRadius}
                    fill={fillFor(level)}
                  />
                  {pattern || chartPattern ? (
                    <rect
                      width={cellSize}
                      height={cellSize}
                      rx={cornerRadius}
                      fill={
                        pattern
                          ? `url(#${id}-${level})`
                          : (chartPattern ?? undefined)
                      }
                    />
                  ) : null}
                </svg>
              </li>
            );
          })}
        </ul>
      )}
      <span className={labelClass} aria-hidden="true">
        {moreLabel ?? messages.heatmapMore}
      </span>
    </div>
  );
}

/** The level scale, Less to More: each swatch names its level and value range, and hovering one dims the others. */
export const HeatmapLegend = withChartRole(HeatmapLegendImpl, {
  layer: "html-after",
});
