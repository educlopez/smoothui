"use client";

import { cn } from "@repo/smoothui-utils";
import * as React from "react";
import { useChartMessages } from "./chart-a11y";
import { type ChartColor, chartColorVar } from "./chart-colors";
import { useOptionalChart, withChartRole } from "./chart-context";
import { useChartFormat } from "./chart-format";
import type { FormatNumberOptions } from "./format-number";

const toPercent = (ratio: number) => `${ratio * PERCENT}%`;
const PERCENT = 100;

/** One entry of a legend. */
export interface ChartLegendEntry {
  color?: ChartColor;
  /** Two or more roles for one entry (a series that changes colour, such as profit and loss); the marker splits
   * between them. */
  colors?: ChartColor[];
  label: string;
  /** Most the value can reach, for `ChartLegendProgress`. Defaults to the sum of the values. */
  maxValue?: number;
  /** Value shown by `ChartLegendValue` and used for percentages. */
  value?: number;
}

interface LegendContextValue {
  hoveredIndex: number | null;
  items: ChartLegendEntry[];
  setHoveredIndex: (index: number | null) => void;
  total: number;
}

const LegendContext = React.createContext<LegendContextValue | null>(null);
const LegendItemContext = React.createContext<{
  item: ChartLegendEntry;
  index: number;
} | null>(null);

function useLegend() {
  const value = React.useContext(LegendContext);
  if (!value) {
    throw new Error("Legend parts must be used inside ChartLegend.");
  }
  return value;
}
function useLegendItem() {
  const value = React.useContext(LegendItemContext);
  if (!value) {
    throw new Error("Legend item parts must be used inside ChartLegendItem.");
  }
  return value;
}

/**
 * @description The list of series of a chart with their markers, values and shares, composed from ChartLegendItem, ChartLegendMarker, ChartLegendLabel, ChartLegendValue and ChartLegendProgress.
 * @whenToUse A chart with two or more series, or a part-to-whole chart whose shares need words.
 */
export interface ChartLegendProps extends Omit<
  React.ComponentProps<"div">,
  "title"
> {
  /** Custom entry layout; each child renders once per item. Defaults to marker, label and value. */
  children?: React.ReactNode;
  /** The entry the pointer or keyboard is on, when controlled. */
  hoveredIndex?: number | null;
  /** Entries. Inside a cartesian chart, defaults to its series. */
  items?: ChartLegendEntry[];
  /** `row` wraps entries on one line; `column` stacks them. Defaults to `row`. */
  layout?: "row" | "column";
  /** Called when the hovered entry changes; pair it with the chart's `hoveredIndex` to dim the rest. */
  onHoverChange?: (index: number | null) => void;
  /** Heading above the entries. */
  title?: React.ReactNode;
  titleClassName?: string;
}

function ChartLegendImpl({
  items: itemsProp,
  hoveredIndex,
  onHoverChange,
  title,
  titleClassName,
  layout = "row",
  className,
  children,
  ...props
}: ChartLegendProps) {
  const chart = useOptionalChart();
  const messages = useChartMessages();
  const items = React.useMemo<ChartLegendEntry[]>(
    () =>
      itemsProp ??
      chart?.series.map((s) => ({
        color: s.color,
        colors: s.colors,
        label: s.name,
      })) ??
      [],
    [itemsProp, chart?.series],
  );
  const [innerHovered, setInnerHovered] = React.useState<number | null>(null);
  const hovered = hoveredIndex === undefined ? innerHovered : hoveredIndex;
  const setHoveredIndex = React.useCallback(
    (index: number | null) => {
      if (hoveredIndex === undefined) {
        setInnerHovered(index);
      }
      onHoverChange?.(index);
    },
    [hoveredIndex, onHoverChange],
  );
  const total = items.reduce((sum, item) => sum + (item.value ?? 0), 0);
  return (
    <LegendContext.Provider
      value={{ hoveredIndex: hovered, items, setHoveredIndex, total }}
    >
      <div
        {...props}
        data-slot="chart-legend"
        className={cn("flex flex-col gap-2", className)}
      >
        {title ? (
          <p
            className={cn(
              "font-medium text-muted-foreground text-xs",
              titleClassName,
            )}
          >
            {title}
          </p>
        ) : null}
        <ul
          aria-label={typeof title === "string" ? title : messages.legend}
          className={cn(
            "flex gap-x-4 gap-y-2",
            layout === "row" ? "flex-wrap items-center" : "flex-col",
          )}
        >
          {items.map((item, index) => (
            <LegendItemContext.Provider
              // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
              key={`${item.label}-${index}`}
              value={{ index, item }}
            >
              {children ?? (
                <ChartLegendItem>
                  <ChartLegendMarker />
                  <ChartLegendLabel />
                  {item.value !== undefined && <ChartLegendValue />}
                </ChartLegendItem>
              )}
            </LegendItemContext.Provider>
          ))}
        </ul>
      </div>
    </LegendContext.Provider>
  );
}

/**
 * A legend for any chart: a marker, a label and an optional value or progress per entry.
 */
export const ChartLegend = withChartRole(ChartLegendImpl, {
  layer: "html-after",
});

/** One entry; hovering or focusing it reports its index through `onHoverChange`. */
export function ChartLegendItem({
  className,
  children,
  ...props
}: React.ComponentProps<"li">) {
  const { hoveredIndex, setHoveredIndex } = useLegend();
  const { index } = useLegendItem();
  const dimmed = hoveredIndex !== null && hoveredIndex !== index;
  return (
    <li
      {...props}
      data-slot="chart-legend-item"
      data-active={hoveredIndex === index || undefined}
      onPointerEnter={() => setHoveredIndex(index)}
      onPointerLeave={() => setHoveredIndex(null)}
      className={cn(
        "flex min-w-0 items-center gap-2 text-xs transition-opacity duration-150 ease-out motion-reduce:transition-none",
        dimmed && "opacity-40",
        className,
      )}
    >
      {children}
    </li>
  );
}

/** Hard stops between equal slices of each role, top-left to bottom-right. */
function splitSwatch(colors: ChartColor[]): string {
  const step = PERCENT / colors.length;
  const stops = colors.map(
    (color, i) => `${chartColorVar(color)} ${i * step}% ${(i + 1) * step}%`,
  );
  return `linear-gradient(135deg, ${stops.join(", ")})`;
}

/** The colour swatch of an entry. */
export function ChartLegendMarker({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const { item, index } = useLegendItem();
  const split = item.colors && item.colors.length > 1 ? item.colors : null;
  return (
    <span
      {...props}
      aria-hidden="true"
      data-slot="chart-legend-marker"
      className={cn("size-2 shrink-0 rounded-full", className)}
      style={{
        backgroundColor: split ? undefined : chartColorVar(item.color, index),
        backgroundImage: split ? splitSwatch(split) : undefined,
        ...props.style,
      }}
    />
  );
}

/** The label of an entry. */
export function ChartLegendLabel({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const { item } = useLegendItem();
  return (
    <span
      {...props}
      data-slot="chart-legend-label"
      className={cn("truncate text-muted-foreground", className)}
    >
      {item.label}
    </span>
  );
}

export interface ChartLegendValueProps extends React.ComponentProps<"span"> {
  /** Formats the share, given as percentage points (12.5 for 12.5%). */
  formatPercentage?: (percent: number) => string;
  /** `format-number` options or a function for the value. */
  formatValue?: FormatNumberOptions | ((value: number) => string);
  percentageClassName?: string;
  /** Also show the entry's share of the total. */
  showPercentage?: boolean;
}

/** The value of an entry, optionally with its share of the total. */
export function ChartLegendValue({
  showPercentage = false,
  percentageClassName,
  formatValue,
  formatPercentage,
  className,
  ...props
}: ChartLegendValueProps) {
  const { total } = useLegend();
  const { item } = useLegendItem();
  const locale = useOptionalChart()?.format.locale;
  const format = useChartFormat(
    typeof formatValue === "function"
      ? { formatValue, locale }
      : { locale, valueFormat: formatValue },
  );
  const percentFormat = useChartFormat({
    locale,
    valueFormat: { maximumFractionDigits: 0, style: "percent" },
  });
  if (item.value === undefined) {
    return null;
  }
  const share = total ? (item.value / total) * 100 : 0;
  return (
    <span
      {...props}
      data-slot="chart-legend-value"
      className={cn(
        "ms-auto ps-2 font-medium text-foreground tabular-nums",
        className,
      )}
    >
      {format.value(item.value)}
      {showPercentage ? (
        <span
          className={cn(
            "ms-1 font-normal text-muted-foreground",
            percentageClassName,
          )}
        >
          {formatPercentage
            ? formatPercentage(share)
            : percentFormat.value(share)}
        </span>
      ) : null}
    </span>
  );
}

export interface ChartLegendProgressProps extends React.ComponentProps<"span"> {
  /** Track height: `sm` 4px, `md` 6px. Defaults to `sm`. */
  height?: "sm" | "md";
  indicatorClassName?: string;
  trackClassName?: string;
}

/** A thin bar under the entry showing its value against its maximum (or the total). */
export function ChartLegendProgress({
  height = "sm",
  trackClassName,
  indicatorClassName,
  className,
  ...props
}: ChartLegendProgressProps) {
  const { total } = useLegend();
  const { item, index } = useLegendItem();
  const max = item.maxValue ?? total;
  const ratio =
    max > 0 && item.value !== undefined
      ? Math.min(1, Math.max(0, item.value / max))
      : 0;
  return (
    <span
      {...props}
      aria-hidden="true"
      data-slot="chart-legend-progress"
      className={cn(
        "block w-full overflow-hidden rounded-full bg-muted",
        height === "sm" ? "h-1" : "h-1.5",
        trackClassName,
        className,
      )}
    >
      <span
        className={cn("block h-full rounded-full", indicatorClassName)}
        style={{
          backgroundColor: chartColorVar(item.color, index),
          width: toPercent(ratio),
        }}
      />
    </span>
  );
}
