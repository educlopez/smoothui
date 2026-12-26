"use client";

import {
  CHART_CHROME,
  type ChartA11yProps,
  type ChartColor,
  type ChartFormatProps,
  type ChartFormatters,
  type ChartMargin,
  ChartMessagesProvider,
  type ChartMotion,
  ChartPattern,
  type ChartPatternPreset,
  type ChartStatusProps,
  chartColorVar,
  chartPointerExit,
  chartRoleOf,
  parseAspectRatio,
  sequentialColor,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
  useRevealProgress,
} from "@repo/smoothui/components/chart";
import {
  estimateLabelWidth,
  FlowChartFrame,
  type FlowChartMessages,
  type FlowChartMessagesInput,
  splitFlowChildren,
  useFlowChartMessages,
} from "@repo/smoothui/components/flow-chart";
import * as React from "react";
import {
  evenHeatmapThresholds,
  getHeatmapLevel,
  HEATMAP_SEPARATOR_MARK,
  type HeatmapColumn,
  type HeatmapWeekDay,
  heatmapCalendarRow,
} from "./heatmap-calendar";

export {
  buildHeatmapCalendar,
  buildHeatmapRowOpacity,
  evenHeatmapThresholds,
  getHeatmapLevel,
  HEATMAP_SEPARATOR_MARK,
  type HeatmapBin,
  type HeatmapColumn,
  type HeatmapWeekDay,
  heatmapCalendarRow,
} from "./heatmap-calendar";

/** How one level is painted. Index 0 is the empty level; 1 to `levels` the activity levels. */
export interface HeatmapLevelStyle {
  /** Role of the level. Unset: a step of the sequential scale of the chart `color` (the muted surface for level 0). */
  color?: ChartColor;
  /** Paint of the level's cells instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`.
   * The legend keeps the role. */
  fill?: string;
  /** `pattern` draws `pattern` over the level fill, so the level also reads without colour. Defaults to `solid`. */
  fillMode?: "solid" | "pattern";
  /** Pattern preset when `fillMode` is `pattern`. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  /** Role of the pattern lines. Defaults to `foreground`. */
  patternColor?: ChartColor;
}

export type HeatmapLevelStyles = readonly HeatmapLevelStyle[];

/** Column grouping, from a `HeatmapSeparator` child or the root `columnSeparators` prop. */
export interface HeatmapSeparatorConfig {
  every?: number;
  groupBy?: "every" | "quarter";
  /** Horizontal gap between groups, in pixels. */
  spacing?: number;
}

/** A cell as the parts of the chart see it, with its position in the translated plot. */
export interface HeatmapCellGeometry {
  /** Position among the visible columns, from 0. */
  column: number;
  date?: Date;
  key: string;
  /** Name of the cell: the long date in a calendar, row and column labels in a grid. */
  label: string;
  level: number;
  /** Display row, after the `weekStartDay` rotation. */
  row: number;
  value: number | null;
  x: number;
  y: number;
}

export interface HeatmapContextValue {
  active: HeatmapCellGeometry | null;
  /** Paint of a level's SVG cells: its `levelStyles` `fill` when set, else `fillForLevel`. */
  cellFillForLevel?: (level: number) => string;
  cellSize: number;
  cells: HeatmapCellGeometry[];
  chartId: string;
  /** Group index of each visible column (separators). */
  columnGroups: number[];
  /** Visible columns, in order. */
  columns: HeatmapColumn[];
  /** Left edge of a visible column. */
  columnX: (column: number) => number;
  /** Sentence for a cell, used by the tooltip and the live region. */
  describeCell: (cell: HeatmapCellGeometry) => string;
  enterStaggerScale: number;
  /** Paint of a level (pattern levels paint their base fill here; the pattern sits on top). */
  fillForLevel: (level: number) => string;
  format: ChartFormatters;
  gap: number;
  height: number;
  /** Level emphasised from the legend. */
  hoveredLevel: number | null;
  innerHeight: number;
  innerWidth: number;
  interactive: boolean;
  levels: number;
  /** A level in words. */
  levelText: (level: number) => string;
  margin: ChartMargin;
  messages: FlowChartMessages;
  mode: "calendar" | "grid";
  motion: ChartMotion;
  overlay: HTMLDivElement | null;
  /** Pattern fill of a level, or null for solid levels. */
  patternForLevel: (level: number) => string | null;
  revealProgress: number;
  /** Display row labels: weekday names in a calendar, `rowLabels` in a grid. */
  rowLabels: string[];
  rows: number;
  /** Top edge of a display row. */
  rowY: (row: number) => number;
  setActive: (cell: HeatmapCellGeometry | null) => void;
  setHoveredLevel: (level: number | null) => void;
  thresholds: number[];
  /** A cell value in full, or the no-value text. */
  valueText: (value: number | null) => string;
  weekStartDay: HeatmapWeekDay;
  width: number;
}

const HeatmapContext = React.createContext<HeatmapContextValue | null>(null);

/** Everything a heatmap part needs. Throws outside `HeatmapChart`. */
export function useHeatmap(): HeatmapContextValue {
  const value = React.useContext(HeatmapContext);
  if (!value) {
    throw new Error("useHeatmap must be used inside HeatmapChart.");
  }
  return value;
}

/** Same as `useHeatmap`, or null outside a chart (the legend also works on its own). */
export function useOptionalHeatmap(): HeatmapContextValue | null {
  return React.useContext(HeatmapContext);
}

/**
 * Props of `HeatmapChart`. A grid of cells shaded by a value, including the calendar layout with weeks as columns, a
 * level legend and keyboard navigation between cells. Use it for activity or intensity across two dimensions, such as
 * day by hour or a year of daily counts. Use `LineChart` for one trend over time.
 */
export interface HeatmapChartProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    ChartFormatProps,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages"> {
  /** Play the column sweep. Defaults to true. */
  animate?: boolean;
  /** Column sweep in milliseconds. Defaults to the chart reveal duration; 0 under reduced motion. */
  animationDuration?: number;
  /** CSS aspect ratio for `layout="fill"` when `height` is unset. Defaults to `"3 / 1"`. */
  aspectRatio?: string;
  /** Fixed cell size in pixels; 0 sizes cells to fit. Defaults to 0. */
  binSize?: number;
  /** Ascending thresholds between the activity levels (`levels - 1` values). Defaults to equal steps up to the maximum. */
  bins?: number[];
  children?: React.ReactNode;
  /** Role the sequential scale is mixed from. Defaults to `chart-1`. */
  color?: ChartColor;
  /** Column grouping without a `HeatmapSeparator` child. */
  columnSeparators?: HeatmapSeparatorConfig;
  /** One column per week (calendar) or per category (grid), with its cells. */
  data: HeatmapColumn[];
  /** Scales how much the sweep spreads across columns. Defaults to 1. */
  enterStaggerScale?: number;
  /** Gap between cells in pixels. Defaults to 2. */
  gap?: number;
  /** Fixed height for `layout="fill"`. */
  height?: number;
  /** The cell the pointer or keyboard is on, when controlled: `{ column, row }` in visible columns and display rows. */
  hoveredCell?: { column: number; row: number } | null;
  /** Turn off pointer and keyboard exploration. Defaults to true. */
  interactive?: boolean;
  /** `fluid` takes the height of its cells; `fill` fits the cells in `height` or `aspectRatio`. Defaults to `fluid`. */
  layout?: "fluid" | "fill";
  /** Per-level role and pattern; index 0 is the empty level. Pass the same value to `HeatmapLegend` outside the chart. */
  levelStyles?: HeatmapLevelStyles;
  /** Activity levels besides the empty one. Defaults to 4, or `bins.length + 1`. */
  levels?: number;
  /** Space around the grid. Unset sides follow the axes the chart has. */
  margin?: Partial<ChartMargin>;
  /** Replaces any of the English strings, shared (`chart`, `loading`...) or of the heatmap (`heatmapCell`...). */
  messages?: FlowChartMessagesInput;
  /**
   * `calendar` places each cell on the row of its date's weekday, rotated by `weekStartDay`; `grid` uses each cell's
   * `bin` as its row. Defaults to `calendar` when the cells have dates, else `grid`.
   */
  mode?: "calendar" | "grid";
  /** Called when the active cell changes. */
  onHoverChange?: (cell: HeatmapCellGeometry | null) => void;
  /** Row names of a grid, top to bottom. */
  rowLabels?: string[];
  /** Column count used to size cells, so they keep their size while `xDomain` changes. */
  sizingColumnCount?: number;
  /** First row of a calendar: 0 Sunday to 6 Saturday. Defaults to 0. */
  weekStartDay?: HeatmapWeekDay;
  /** Visible date range of a calendar: columns whose days fall outside it are left out. */
  xDomain?: [Date, Date];
}

const REFERENCE_SUNDAY = new Date(2026, 0, 4);

function columnDate(column: HeatmapColumn): Date | undefined {
  return column.bins.find((b) => b.date instanceof Date)?.date;
}

/**
 * A heatmap: a contribution calendar (one column per week, one row per weekday) or a plain grid of categories. Cell
 * values map to levels through `bins`, and levels to steps of a sequential scale of one role. Compose it with
 * `HeatmapCells`, `HeatmapXAxis`, `HeatmapYAxis`, `HeatmapSeparator`, `HeatmapTooltip` and `HeatmapLegend`.
 */
export function HeatmapChart({ messages, ...props }: HeatmapChartProps) {
  return (
    <ChartMessagesProvider messages={messages}>
      <HeatmapChartPlot {...props} />
    </ChartMessagesProvider>
  );
}

function HeatmapChartPlot({
  data,
  mode: modeProp,
  rowLabels: rowLabelsProp,
  xDomain,
  sizingColumnCount,
  layout = "fluid",
  margin: marginProp,
  binSize = 0,
  gap = 2,
  color = "chart-1",
  bins,
  levels: levelsProp,
  levelStyles,
  height,
  aspectRatio = "3 / 1",
  animationDuration,
  enterStaggerScale = 1,
  animate = true,
  columnSeparators,
  weekStartDay = 0,
  hoveredCell,
  onHoverChange,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  valueFormat,
  formatValue,
  xFormat,
  formatX,
  locale,
  children,
  ...props
}: Omit<HeatmapChartProps, "messages">) {
  const chartId = useChartId("heatmap");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = React.useState<HTMLDivElement | null>(null);
  const messages = useFlowChartMessages();
  const format = useChartFormat({
    formatValue,
    formatX,
    locale,
    valueFormat,
    xFormat,
  });
  const motion = useChartMotion({ revealMs: animationDuration });
  const ratio = parseAspectRatio(aspectRatio);
  const dims = useChartDimensions(
    containerRef,
    layout === "fluid" ? { height: 1 } : { aspectRatio: ratio, height },
  );
  const { width } = dims;

  const mode =
    modeProp ??
    (data.some((c) => c.bins.some((b) => b.date instanceof Date))
      ? "calendar"
      : "grid");
  const { before, after, svg, elements } = splitFlowChildren(children);
  const hasX = elements.some((el) => chartRoleOf(el)?.axis === "x");
  const hasY = elements.some((el) => chartRoleOf(el)?.axis === "y");
  const separatorElement = elements.find(
    (el) =>
      (el.type as unknown as Record<string, unknown>)?.[
        HEATMAP_SEPARATOR_MARK
      ] === true,
  );
  const separator: HeatmapSeparatorConfig | undefined = separatorElement
    ? (separatorElement.props as HeatmapSeparatorConfig)
    : columnSeparators;

  const columns = React.useMemo(() => {
    if (!xDomain || mode !== "calendar") {
      return data;
    }
    const [from, to] = xDomain.map((d) => d.getTime());
    return data.filter((c) =>
      c.bins.some(
        (b) => b.date && b.date.getTime() >= from && b.date.getTime() <= to,
      ),
    );
  }, [data, xDomain, mode]);

  const rows =
    mode === "calendar"
      ? 7
      : Math.max(
          rowLabelsProp?.length ?? 0,
          ...columns.flatMap((c) => c.bins.map((b) => b.bin + 1)),
          1,
        );

  const rowLabels = React.useMemo(() => {
    if (mode === "grid") {
      return Array.from(
        { length: rows },
        (_, r) => rowLabelsProp?.[r] ?? String(r + 1),
      );
    }
    const weekday = new Intl.DateTimeFormat(format.locale, {
      weekday: "short",
    });
    return Array.from({ length: 7 }, (_, r) => {
      const day = new Date(REFERENCE_SUNDAY);
      day.setDate(REFERENCE_SUNDAY.getDate() + ((r + weekStartDay) % 7));
      return weekday.format(day);
    });
  }, [mode, rows, rowLabelsProp, format.locale, weekStartDay]);

  // Column groups for separators.
  const columnGroups = React.useMemo(() => {
    if (!separator) {
      return columns.map(() => 0);
    }
    if ((separator.groupBy ?? "every") === "every") {
      const every = Math.max(1, Math.round(separator.every ?? columns.length));
      return columns.map((_, i) => Math.floor(i / every));
    }
    let group = 0;
    let previous: number | null = null;
    return columns.map((column) => {
      const date = columnDate(column);
      const key = date
        ? date.getFullYear() * 4 + Math.floor(date.getMonth() / 3)
        : previous;
      if (previous !== null && key !== null && key !== previous) {
        group += 1;
      }
      if (key !== null) {
        previous = key;
      }
      return group;
    });
  }, [separator, columns]);
  const groupCount = (columnGroups.at(-1) ?? 0) + 1;
  const spacing = separator ? Math.max(0, separator.spacing ?? 0) : 0;

  const yLabelWidth = hasY
    ? Math.max(...rowLabels.map(estimateLabelWidth), 0) + 8
    : 0;
  const margin: ChartMargin = {
    bottom: marginProp?.bottom ?? 2,
    left: marginProp?.left ?? (hasY ? yLabelWidth : 2),
    right: marginProp?.right ?? 2,
    top: marginProp?.top ?? (hasX ? 20 : 2),
  };
  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const sizingColumns = Math.max(1, sizingColumnCount ?? columns.length);
  const fitWidth =
    (innerWidth - gap * (sizingColumns - 1) - spacing * (groupCount - 1)) /
    sizingColumns;
  const fluid = layout === "fluid";
  const fitHeight =
    (dims.height - margin.top - margin.bottom - gap * (rows - 1)) / rows;
  let cellSize = Math.max(2, Math.min(fitWidth, fitHeight));
  if (binSize > 0) {
    cellSize = binSize;
  } else if (fluid) {
    cellSize = Math.max(2, Math.min(32, fitWidth));
  }
  const measuredHeight = fluid
    ? margin.top + rows * cellSize + (rows - 1) * gap + margin.bottom
    : dims.height;
  const innerHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);

  const columnX = React.useCallback(
    (column: number) =>
      column * (cellSize + gap) + (columnGroups[column] ?? 0) * spacing,
    [cellSize, gap, columnGroups, spacing],
  );
  const rowY = React.useCallback(
    (row: number) => row * (cellSize + gap),
    [cellSize, gap],
  );

  const maxValue = Math.max(
    0,
    ...columns.flatMap((c) => c.bins.map((b) => b.count ?? 0)),
  );
  const levels = Math.max(
    1,
    Math.round(levelsProp ?? (bins ? bins.length + 1 : 4)),
  );
  const thresholds = React.useMemo(
    () =>
      bins
        ? [...bins].sort((a, b) => a - b)
        : evenHeatmapThresholds(maxValue, levels),
    [bins, maxValue, levels],
  );

  const cells = React.useMemo<HeatmapCellGeometry[]>(() => {
    const out: HeatmapCellGeometry[] = [];
    columns.forEach((column, i) => {
      for (const bin of column.bins) {
        let row = bin.bin;
        if (mode === "calendar") {
          row = bin.date
            ? heatmapCalendarRow(bin.date, weekStartDay)
            : (bin.bin - weekStartDay + 7) % 7;
        }
        if (row < 0 || row >= rows) {
          continue;
        }
        const label =
          mode === "calendar" && bin.date
            ? format.xLong(bin.date)
            : (bin.label ??
              `${rowLabels[row] ?? row + 1}, ${column.label ?? i + 1}`);
        out.push({
          column: i,
          date: bin.date,
          key: `${i}:${row}`,
          label,
          level: getHeatmapLevel(bin.count, thresholds),
          row,
          value: bin.count,
          x: columnX(i),
          y: rowY(row),
        });
      }
    });
    return out;
  }, [
    columns,
    mode,
    weekStartDay,
    rows,
    format,
    rowLabels,
    columnX,
    rowY,
    thresholds,
  ]);

  const cellIndex = React.useMemo(
    () => new Map(cells.map((c) => [c.key, c])),
    [cells],
  );

  const fillForLevel = React.useCallback(
    (level: number) => {
      const style = levelStyles?.[level];
      if (style?.color) {
        return chartColorVar(style.color);
      }
      if (level <= 0) {
        return CHART_CHROME.track;
      }
      return sequentialColor(level / levels, color);
    },
    [levelStyles, levels, color],
  );
  const cellFillForLevel = React.useCallback(
    (level: number) => levelStyles?.[level]?.fill ?? fillForLevel(level),
    [levelStyles, fillForLevel],
  );
  const patternForLevel = React.useCallback(
    (level: number) =>
      levelStyles?.[level]?.fillMode === "pattern"
        ? `url(#${chartId}-level-${level})`
        : null,
    [levelStyles, chartId],
  );
  const levelText = React.useCallback(
    (level: number) => messages.heatmapLevel(level, levels),
    [messages, levels],
  );
  const valueText = React.useCallback(
    (value: number | null) =>
      value === null ? messages.heatmapNoValue : format.value(value),
    [messages, format],
  );
  const describeCell = React.useCallback(
    (cell: HeatmapCellGeometry) =>
      messages.heatmapCell(
        cell.label,
        valueText(cell.value),
        levelText(cell.level),
      ),
    [messages, valueText, levelText],
  );

  const [innerActive, setInnerActive] =
    React.useState<HeatmapCellGeometry | null>(null);
  let active: HeatmapCellGeometry | null = null;
  if (hoveredCell === undefined) {
    active = innerActive ? (cellIndex.get(innerActive.key) ?? null) : null;
  } else if (hoveredCell) {
    active = cellIndex.get(`${hoveredCell.column}:${hoveredCell.row}`) ?? null;
  }
  const setActive = React.useCallback(
    (cell: HeatmapCellGeometry | null) => {
      if (hoveredCell === undefined) {
        setInnerActive(cell);
      }
      onHoverChange?.(cell);
    },
    [hoveredCell, onHoverChange],
  );
  const [hoveredLevel, setHoveredLevel] = React.useState<number | null>(null);

  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready" && animate,
  );

  const onPlotKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const next = nextHeatmapCell(
      event.key,
      active,
      cells,
      cellIndex,
      columns.length,
      rows,
    );
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActive(next);
  };

  const context: HeatmapContextValue = {
    active,
    cellFillForLevel,
    cellSize,
    cells,
    chartId,
    columnGroups,
    columns,
    columnX,
    describeCell,
    enterStaggerScale,
    fillForLevel,
    format,
    gap,
    height: measuredHeight,
    hoveredLevel,
    innerHeight,
    innerWidth,
    interactive,
    levels,
    levelText,
    margin,
    messages,
    mode,
    motion,
    overlay,
    patternForLevel,
    revealProgress,
    rowLabels,
    rows,
    rowY,
    setActive,
    setHoveredLevel,
    thresholds,
    valueText,
    weekStartDay,
    width,
  };

  let sizeStyle: React.CSSProperties = { height: measuredHeight };
  if (layout !== "fluid") {
    sizeStyle = height === undefined ? { aspectRatio } : { height };
  }

  return (
    <HeatmapContext.Provider value={context}>
      <FlowChartFrame
        {...props}
        name="heatmap-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        skeleton="grid"
        summary={summary}
        interactive={interactive}
        hasItems={cells.length > 0}
        keyboardHint={messages.heatmapKeyboardHint}
        announcement={active ? describeCell(active) : ""}
        onPlotKeyDown={onPlotKeyDown}
        onPlotBlur={() => setActive(null)}
        containerRef={containerRef}
        onOverlay={setOverlay}
        sizeStyle={sizeStyle}
        width={width}
        height={measuredHeight}
        before={before}
        after={after}
        svg={
          <g
            transform={`translate(${margin.left},${margin.top})`}
            {...chartPointerExit(
              interactive ? () => setActive(null) : undefined,
            )}
          >
            <defs>
              {levelStyles?.map((style, level) =>
                style?.fillMode === "pattern" ? (
                  <ChartPattern
                    // biome-ignore lint/suspicious/noArrayIndexKey: one pattern per level, and the level is its index.
                    key={level}
                    id={`${chartId}-level-${level}`}
                    preset={style.pattern ?? "diagonal-up"}
                    color={style.patternColor ?? "foreground"}
                    opacity={0.35}
                  />
                ) : null,
              )}
            </defs>
            {svg}
          </g>
        }
      />
    </HeatmapContext.Provider>
  );
}

/** Next active cell after a key press, `null` to clear, or undefined when the key is not a navigation key. */
export function nextHeatmapCell(
  key: string,
  current: HeatmapCellGeometry | null,
  cells: readonly HeatmapCellGeometry[],
  index: Map<string, HeatmapCellGeometry>,
  columnCount: number,
  rowCount: number,
): HeatmapCellGeometry | null | undefined {
  const navigation = [
    "ArrowRight",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "Escape",
  ];
  if (!(navigation.includes(key) && cells.length)) {
    return;
  }
  if (key === "Escape") {
    return null;
  }
  if (!current) {
    const ordered = [...cells].sort(
      (a, b) => a.column - b.column || a.row - b.row,
    );
    return key === "End" ? ordered.at(-1) : ordered[0];
  }
  const scan = (dc: number, dr: number) => {
    let c = current.column + dc;
    let r = current.row + dr;
    while (c >= 0 && c < columnCount && r >= 0 && r < rowCount) {
      const cell = index.get(`${c}:${r}`);
      if (cell) {
        return cell;
      }
      c += dc;
      r += dr;
    }
    return current;
  };
  if (key === "ArrowRight") {
    return scan(1, 0);
  }
  if (key === "ArrowLeft") {
    return scan(-1, 0);
  }
  if (key === "ArrowDown") {
    return scan(0, 1);
  }
  if (key === "ArrowUp") {
    return scan(0, -1);
  }
  const inRow = cells
    .filter((c) => c.row === current.row)
    .sort((a, b) => a.column - b.column);
  return key === "Home" ? inRow[0] : inRow.at(-1);
}

export type {
  HeatmapCellsProps,
  HeatmapLegendProps,
  HeatmapSeparatorProps,
  HeatmapTooltipProps,
  HeatmapXAxisProps,
  HeatmapYAxisProps,
} from "./heatmap-parts";
// Parts of the family, so one install brings the whole chart.
export {
  HeatmapCells,
  HeatmapLegend,
  HeatmapSeparator,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "./heatmap-parts";

export default HeatmapChart;
