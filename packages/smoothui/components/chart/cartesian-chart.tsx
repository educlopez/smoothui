"use client";

import { cn } from "@repo/smoothui-utils";
import { extent as d3Extent } from "d3-array";
import {
  type ScaleLinear,
  scaleBand,
  scaleLinear,
  scalePoint,
  scaleTime,
} from "d3-scale";
import {
  stack as d3Stack,
  stackOffsetDiverging,
  stackOffsetExpand,
  stackOrderNone,
} from "d3-shape";
import { MotionConfig } from "motion/react";
import * as React from "react";
import {
  CHART_FOCUS_RING,
  type ChartA11yProps,
  ChartLiveRegion,
  ChartMessagesProvider,
  ChartSummary,
  chartPointerExit,
  nextIndexForKey,
  useChartMessages,
} from "./chart-a11y";
import { type ChartColor, isChartColor, paletteColor } from "./chart-colors";
import {
  type CartesianChartContextValue,
  CartesianChartProvider,
  type ChartDatum,
  type ChartMargin,
  type ChartSeriesDescriptor,
  type ChartXKind,
  chartRoleOf,
  flattenChartChildren,
} from "./chart-context";
import {
  type ChartFormatProps,
  type ChartXValue,
  useChartFormat,
} from "./chart-format";
import {
  useChartMotion,
  useChartReducedMotion,
  useRevealProgress,
  useTweenedNumbers,
} from "./chart-motion";
import { useChartId } from "./chart-patterns";
import {
  type ChartSkeletonShape,
  ChartState,
  type ChartStatusProps,
} from "./chart-state";
import { parseAspectRatio, useChartDimensions } from "./use-chart-dimensions";

/** Props every cartesian root (LineChart, AreaChart, BarChart, ScatterChart, ComposedChart) shares. */
export interface CartesianChartProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    ChartFormatProps,
    ChartStatusProps,
    ChartA11yProps {
  /** Reveal duration in milliseconds. Defaults to 400; 0 under reduced motion. */
  animationDuration?: number;
  /** CSS aspect ratio of the chart, such as `"2 / 1"`, used when `height` is unset. Defaults to `"2 / 1"`. */
  aspectRatio?: string;
  children?: React.ReactNode;
  /** The rows to plot. A named interface works: rows need no index signature. */
  data: readonly object[];
  /** Fixed height in pixels. Wins over `aspectRatio`. */
  height?: number;
  /** The point the pointer or keyboard is on, when controlled. */
  hoveredIndex?: number | null;
  /** Turn off pointer and keyboard exploration (no tooltip, no focus stop). Defaults to true. */
  interactive?: boolean;
  /** Space around the plot. Unset sides are computed from the axes the chart has. */
  margin?: Partial<ChartMargin>;
  /** Called when the active point changes. */
  onHoverChange?: (index: number | null) => void;
  /** Changing it replays the reveal; keep it stable while data updates so the chart morphs instead. */
  revealSignature?: string | number;
  /** Stack the stackable series in child order (first child at the bottom). */
  stacked?: boolean;
  /** With `stacked`, `expand` scales each row to fill 0–1. Defaults to `none`. */
  stackOffset?: "none" | "expand";
  /** Tween the value domain when `xDomain` changes. Defaults to false. */
  tweenYDomainOnXDomainChange?: boolean;
  /** Key of the category (x) value of each row. Defaults to `date`. */
  xDataKey?: string;
  /** Visible category range, for brush zoom. Rows outside it are clipped. */
  xDomain?: [ChartXValue, ChartXValue];
  /** Full dataset length when `xDomain` is set, so band padding stays the same while zoomed. */
  xDomainSlotCount?: number;
  /** Fixed value domain of the left axis. Data beyond it is clipped. */
  yDomain?: [number, number];
  /** Tween the value domain when it changes. Defaults to true. */
  yDomainTween?: boolean;
  /** Value-domain tween in milliseconds. Defaults to 300. */
  yDomainTweenDuration?: number;
  /** Upper bound of the left value axis; the lower bound still follows the data. */
  yScaleDomainMax?: number;
}

/** Root-specific options the family roots pass to the shell; not part of the public props. */
export interface CartesianChartShellOptions {
  /**
   * The values the live region reads for the active row, in place of one value per series. For roots whose series
   * plot derived keys (a waterfall's running total, a box plot's quartiles) and would otherwise announce the wrong one.
   */
  announceValues?: (
    datum: ChartDatum,
  ) => { label: string; value: number | null }[];
  /** Outer padding of band and point scales, 0–1. */
  bandOuterPadding?: number;
  /** Inner padding of band scales, 0–1. */
  bandPadding?: number;
  /** Start the value domain at zero even when no area or bar asks for it. */
  includeZero?: boolean;
  /** Name written to `data-chart`. */
  name: string;
  orientation?: "vertical" | "horizontal";
  /** Skeleton drawn while loading. */
  skeleton?: ChartSkeletonShape;
  /** Category scale. `auto` picks time for dates, linear for numbers, point for labels. */
  xScale?: "auto" | ChartXKind;
}

const DEFAULT_MARGIN = { bottom: 8, left: 8, right: 12, top: 12 } as const;
const X_AXIS_SPACE = 24;
/** Height in pixels of each extra line of a wrapped x-axis label. */
const X_AXIS_LINE = 14;
const LABEL_CHAR_WIDTH = 7;
const Y_AXIS_GAP = 10;

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Domain of a continuous category scale: one unit either side of a single value, `[0, 1]` when unknown. */
function continuousDomain(lo: number, hi: number): [number, number] {
  if (!(Number.isFinite(lo) && Number.isFinite(hi))) {
    return [0, 1];
  }
  return lo === hi ? [lo - 1, hi + 1] : [lo, hi];
}

function inferXKind(values: unknown[]): ChartXKind {
  const first = values.find((v) => v !== null && v !== undefined);
  if (first instanceof Date) {
    return "time";
  }
  if (typeof first === "number") {
    return "linear";
  }
  return "point";
}

function asXValue(value: unknown): ChartXValue {
  if (value instanceof Date || typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    return value;
  }
  return String(value ?? "");
}

/** Key of a series child: its `dataKey`, else one built from its extent keys (bands). */
function seriesKeyOf(
  dataKey: unknown,
  kind: string,
  extentKeys: string[],
): string | undefined {
  if (typeof dataKey === "string") {
    return dataKey;
  }
  return extentKeys.length ? `${kind}:${extentKeys.join(":")}` : undefined;
}

/** Colour of a series child: its own role, else its palette position, else the comparison grey. */
function seriesColorOf(
  color: unknown,
  takesPosition: boolean,
  index: number,
): ChartColor {
  if (isChartColor(color)) {
    return color as ChartColor;
  }
  return takesPosition ? paletteColor(index) : "comparison";
}

/** Display name of a series child: `name`, else `label`, else its key. */
function seriesNameOf(props: Record<string, unknown>, key: string): string {
  if (typeof props.name === "string") {
    return props.name;
  }
  return typeof props.label === "string" ? props.label : key;
}

/** Reads the series children into descriptors, in child order, with position colours applied. */
function describeSeries(children: React.ReactNode): {
  series: ChartSeriesDescriptor[];
  axes: { x: boolean; y: { id: string; orientation: string }[] };
} {
  const series: ChartSeriesDescriptor[] = [];
  const axes = { x: false, y: [] as { id: string; orientation: string }[] };
  let palettePosition = 0;
  for (const element of flattenChartChildren(children)) {
    const role = chartRoleOf(element);
    if (!role) {
      continue;
    }
    const props = element.props as Record<string, unknown>;
    if (role.axis === "x") {
      axes.x = true;
    }
    if (role.axis === "y") {
      axes.y.push({
        id: String(props.yAxisId ?? "left"),
        orientation: String(
          props.orientation ?? (props.yAxisId === "right" ? "right" : "left"),
        ),
      });
    }
    if (!role.series) {
      continue;
    }
    const extentKeys = (role.extentProps ?? [])
      .map((p) => props[p])
      .filter((v): v is string => typeof v === "string");
    // A part without its own dataKey (a band) still widens the domain through its extent keys.
    const key = seriesKeyOf(props.dataKey, role.series, extentKeys);
    if (!key) {
      continue;
    }
    // Bands and hidden helper series take no palette position, so a band placed first never shifts the lines.
    const takesPosition = role.series !== "band" && role.series !== "other";
    const index = takesPosition ? palettePosition++ : 0;
    // A band names its role `fill`; the legend and tooltip swatch follow it.
    const color = seriesColorOf(
      props.color ?? props.fill,
      takesPosition,
      index,
    );
    const name = seriesNameOf(props, key);
    const { colorAt, colors } = role;
    series.push({
      color,
      colorAt: colorAt ? (value: number) => colorAt(props, value) : undefined,
      colors: colors?.(props),
      extentKeys,
      hideFromTooltip:
        props.hideFromTooltip === true ||
        props.showInTooltip === false ||
        (role.series === "band" && typeof props.label !== "string"),
      index,
      key,
      kind: role.series,
      name,
      stackable:
        role.stackable ?? (role.series === "area" || role.series === "bar"),
      yAxisId: String(props.yAxisId ?? "left"),
    });
  }
  return { axes, series };
}

/**
 * The shell every cartesian chart root renders: it measures the container, computes the category and value scales,
 * stacks, exposes everything through `useChart()`, and handles states, pointer and keyboard exploration, the live
 * announcement and the reveal. Family roots (LineChart, AreaChart, ...) are thin wrappers that pass their defaults.
 */
export function CartesianChart({
  messages,
  ...props
}: CartesianChartProps & { options: CartesianChartShellOptions }) {
  return (
    <ChartMessagesProvider messages={messages}>
      <CartesianChartShell {...props} />
    </ChartMessagesProvider>
  );
}

function CartesianChartShell({
  options,
  data,
  xDataKey = "date",
  margin: marginProp,
  height,
  aspectRatio = "2 / 1",
  animationDuration,
  revealSignature,
  yDomainTween = true,
  yDomainTweenDuration,
  yDomain,
  yScaleDomainMax,
  xDomain,
  xDomainSlotCount,
  tweenYDomainOnXDomainChange = false,
  stacked = false,
  stackOffset = "none",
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
  xFormat,
  formatX,
  className,
  style,
  children,
  "aria-label": ariaLabel,
  ...props
}: CartesianChartProps & { options: CartesianChartShellOptions }) {
  const {
    name,
    xScale: xScaleOption = "auto",
    orientation = "vertical",
    bandPadding = 0.25,
    bandOuterPadding = 0.12,
    includeZero = false,
    skeleton = "block",
  } = options;
  const messages = useChartMessages();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const ratio = parseAspectRatio(aspectRatio);
  const { width, height: measuredHeight } = useChartDimensions(containerRef, {
    aspectRatio: ratio,
    height,
  });
  const reducedMotion = useChartReducedMotion();
  const motion = useChartMotion({
    replaceMs: yDomainTweenDuration,
    revealMs: animationDuration,
  });
  const format = useChartFormat({
    formatValue,
    formatX,
    locale,
    valueFormat,
    xFormat,
  });
  const chartId = useChartId(name);
  const summaryId = `${chartId}-summary`;
  const hintId = `${chartId}-hint`;
  const [overlay, setOverlay] = React.useState<HTMLDivElement | null>(null);

  const { series, axes } = React.useMemo(
    () => describeSeries(children),
    [children],
  );
  const rows = React.useMemo(
    () => (Array.isArray(data) ? (data as ChartDatum[]) : []),
    [data],
  );
  const xValues = React.useMemo(
    () => rows.map((row) => asXValue(row[xDataKey])),
    [rows, xDataKey],
  );
  const xKind: ChartXKind =
    xScaleOption === "auto" ? inferXKind(xValues) : xScaleOption;

  // Margins: room for the axes this chart actually has.
  const valueOfRaw = React.useCallback(
    (key: string, index: number) => toNumber(rows[index]?.[key]),
    [rows],
  );

  // Stacking, in child order; negative values stack down from zero.
  const stackMap = React.useMemo(() => {
    const map = new Map<string, [number, number][]>();
    if (!stacked) {
      return map;
    }
    const groups = new Map<string, ChartSeriesDescriptor[]>();
    for (const s of series) {
      if (s.stackable) {
        const group = groups.get(s.yAxisId);
        if (group) {
          group.push(s);
        } else {
          groups.set(s.yAxisId, [s]);
        }
      }
    }
    for (const group of groups.values()) {
      const keys = group.map((s) => s.key);
      const generator = d3Stack<ChartDatum, string>()
        .keys(keys)
        .value((row, key) => toNumber(row[key]) ?? 0)
        .order(stackOrderNone)
        .offset(
          stackOffset === "expand" ? stackOffsetExpand : stackOffsetDiverging,
        );
      for (const layer of generator(rows)) {
        map.set(
          layer.key,
          layer.map((point) => [point[0], point[1]]),
        );
      }
    }
    return map;
  }, [stacked, stackOffset, series, rows]);

  const stackOf = React.useCallback(
    (key: string, index: number): [number, number] | null => {
      const layer = stackMap.get(key);
      if (layer) {
        return layer[index] ?? null;
      }
      const v = valueOfRaw(key, index);
      return v === null ? null : [0, v];
    },
    [stackMap, valueOfRaw],
  );

  const yAxisIds = React.useMemo(() => {
    const ids = new Set<string>(["left"]);
    for (const s of series) {
      ids.add(s.yAxisId);
    }
    for (const a of axes.y) {
      ids.add(a.id);
    }
    return [...ids];
  }, [series, axes.y]);

  // Target value domain per axis.
  const targetDomains = React.useMemo(() => {
    const out: Record<string, [number, number]> = {};
    for (const id of yAxisIds) {
      const values: number[] = [];
      let zero = includeZero;
      for (const s of series) {
        if (s.yAxisId !== id) {
          continue;
        }
        if (s.kind === "area" || s.kind === "bar") {
          zero = true;
        }
        rows.forEach((row, i) => {
          const edge = stackMap.has(s.key) ? stackOf(s.key, i) : null;
          if (edge) {
            values.push(edge[0], edge[1]);
          } else {
            const v = toNumber(row[s.key]);
            if (v !== null) {
              values.push(v);
            }
          }
          for (const extra of s.extentKeys) {
            const raw = row[extra];
            const extras = Array.isArray(raw) ? raw : [raw];
            for (const r of extras) {
              const n = toNumber(r);
              if (n !== null) {
                values.push(n);
              }
            }
          }
        });
      }
      if (zero) {
        values.push(0);
      }
      let [lo, hi] = d3Extent(values) as [
        number | undefined,
        number | undefined,
      ];
      if (lo === undefined || hi === undefined) {
        [lo, hi] = [0, 1];
      }
      if (lo === hi) {
        [lo, hi] = lo === 0 ? [0, 1] : [Math.min(0, lo), Math.max(0, hi) || 1];
      }
      if (stacked && stackOffset === "expand") {
        [lo, hi] = [0, 1];
      }
      if (id === "left" && yDomain) {
        [lo, hi] = yDomain;
      }
      if (id === "left" && yScaleDomainMax !== undefined) {
        hi = yScaleDomainMax;
      }
      const nice = scaleLinear().domain([lo, hi]).nice(5).domain() as [
        number,
        number,
      ];
      out[id] = yDomain && id === "left" ? [lo, hi] : nice;
    }
    return out;
  }, [
    yAxisIds,
    series,
    rows,
    stackMap,
    stackOf,
    includeZero,
    stacked,
    stackOffset,
    yDomain,
    yScaleDomainMax,
  ]);

  // Tween the domains (skipped while zooming unless asked).
  // A render whose x domain changed is a zoom; one whose y target changed with the same x domain is new data.
  // Kept in state from the previous render (not a ref read while rendering) so React can render it purely.
  const xDomainKey = xDomain ? xDomain.map(String).join("|") : "";
  const flatTarget = yAxisIds.flatMap((id) => targetDomains[id]);
  const targetKey = flatTarget.join(",");
  const [domainTrack, setDomainTrack] = React.useState({
    targetKey,
    xKey: xDomainKey,
    zooming: false,
  });
  let { zooming } = domainTrack;
  if (domainTrack.xKey !== xDomainKey) {
    zooming = true;
    setDomainTrack({ targetKey, xKey: xDomainKey, zooming });
  } else if (domainTrack.targetKey !== targetKey) {
    zooming = false;
    setDomainTrack({ targetKey, xKey: xDomainKey, zooming });
  }
  const tweenIntent =
    !yDomainTween || (zooming && !tweenYDomainOnXDomainChange)
      ? { ...motion.replace, duration: 0 }
      : motion.replace;
  const flatDomains = useTweenedNumbers(flatTarget, tweenIntent);

  // Label width of the value axes, for the margins.
  const tickWidth = React.useCallback(
    (id: string) => {
      const [lo, hi] = targetDomains[id] ?? [0, 1];
      const ticks = scaleLinear().domain([lo, hi]).ticks(5);
      const longest = ticks.reduce(
        (max, t) => Math.max(max, format.tick(t).length),
        1,
      );
      return longest * LABEL_CHAR_WIDTH + Y_AXIS_GAP;
    },
    [targetDomains, format],
  );
  const [xAxisLines, setXAxisLines] = React.useState(1);
  const reserveXAxisLines = React.useCallback(
    (lines: number) => setXAxisLines(Math.max(1, Math.round(lines))),
    [],
  );
  const margin: ChartMargin = React.useMemo(() => {
    const left = axes.y.filter((a) => a.orientation !== "right");
    const right = axes.y.filter((a) => a.orientation === "right");
    const vertical = orientation === "vertical";
    return {
      bottom:
        marginProp?.bottom ??
        DEFAULT_MARGIN.bottom +
          (axes.x || !vertical
            ? X_AXIS_SPACE + (xAxisLines - 1) * X_AXIS_LINE
            : 0),
      left:
        marginProp?.left ??
        DEFAULT_MARGIN.left +
          (vertical && left.length
            ? Math.max(...left.map((a) => tickWidth(a.id)))
            : 0),
      right:
        marginProp?.right ??
        DEFAULT_MARGIN.right +
          (vertical && right.length
            ? Math.max(...right.map((a) => tickWidth(a.id)))
            : 0),
      top: marginProp?.top ?? DEFAULT_MARGIN.top,
    };
  }, [marginProp, axes, orientation, tickWidth, xAxisLines]);

  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const innerHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);
  const categoryLength = orientation === "vertical" ? innerWidth : innerHeight;
  const valueLength = orientation === "vertical" ? innerHeight : innerWidth;

  // Category scale.
  const category = React.useMemo(() => {
    const n = rows.length;
    if (xKind === "band" || xKind === "point") {
      const slots =
        xDomainSlotCount && xDomainSlotCount > n ? xDomainSlotCount : n;
      const domain = rows.map((_, i) => String(i));
      for (let i = n; i < slots; i += 1) {
        domain.push(String(i));
      }
      const scale =
        xKind === "band"
          ? scaleBand<string>()
              .domain(domain)
              .range([0, categoryLength])
              .paddingInner(bandPadding)
              .paddingOuter(bandOuterPadding)
          : scalePoint<string>()
              .domain(domain)
              .range([0, categoryLength])
              .padding(bandOuterPadding);
      const bw =
        xKind === "band"
          ? (scale as ReturnType<typeof scaleBand<string>>).bandwidth()
          : 0;
      const step =
        n > 1
          ? (scale(String(1)) ?? 0) - (scale(String(0)) ?? 0)
          : categoryLength;
      const at = (i: number) => (scale(String(i)) ?? 0) + bw / 2;
      const pixel = (v: ChartXValue) => {
        const i = xValues.findIndex((x) => String(x) === String(v));
        return i === -1 ? Number.NaN : at(i);
      };
      return { at, bandWidth: xKind === "band" ? bw : step, pixel };
    }
    const numeric = xValues.map((v) =>
      v instanceof Date ? v.getTime() : Number(v),
    );
    const [lo, hi] = xDomain
      ? xDomain.map((v) => (v instanceof Date ? v.getTime() : Number(v)))
      : (d3Extent(numeric) as [number, number] | [undefined, undefined] as [
          number,
          number,
        ]);
    const domain = continuousDomain(lo, hi);
    const scale =
      xKind === "time"
        ? scaleTime()
            .domain(domain.map((d) => new Date(d)) as [Date, Date])
            .range([0, categoryLength])
        : scaleLinear().domain(domain).range([0, categoryLength]);
    const pixel = (v: ChartXValue) =>
      scale(v instanceof Date ? v.getTime() : (Number(v) as never)) as number;
    const at = (i: number) =>
      Number.isFinite(numeric[i])
        ? (scale(numeric[i] as never) as number)
        : Number.NaN;
    const step =
      rows.length > 1 ? categoryLength / (rows.length - 1) : categoryLength;
    return { at, bandWidth: step, pixel };
  }, [
    rows,
    xKind,
    xValues,
    xDomain,
    xDomainSlotCount,
    categoryLength,
    bandPadding,
    bandOuterPadding,
  ]);

  // Value scales from the tweened domains.
  const valueScales = React.useMemo(() => {
    const out: Record<string, ScaleLinear<number, number>> = {};
    yAxisIds.forEach((id, i) => {
      const lo = flatDomains[i * 2] ?? targetDomains[id][0];
      const hi = flatDomains[i * 2 + 1] ?? targetDomains[id][1];
      out[id] = scaleLinear()
        .domain([lo, hi])
        .range(
          orientation === "vertical" ? [valueLength, 0] : [0, valueLength],
        );
    });
    return out;
  }, [yAxisIds, flatDomains, targetDomains, valueLength, orientation]);
  const valueScale = React.useCallback(
    (id = "left") => valueScales[id] ?? valueScales.left,
    [valueScales],
  );
  const toPixel = React.useCallback(
    (index: number, value: number, id = "left") => {
      const c = category.at(index);
      const v = valueScale(id)(value);
      return orientation === "vertical" ? { x: c, y: v } : { x: v, y: c };
    },
    [category, valueScale, orientation],
  );

  // Active point: controlled or internal.
  const [innerActive, setInnerActive] = React.useState<number | null>(null);
  const activeIndex = hoveredIndex === undefined ? innerActive : hoveredIndex;
  const setActiveIndex = React.useCallback(
    (index: number | null) => {
      if (hoveredIndex === undefined) {
        setInnerActive(index);
      }
      onHoverChange?.(index);
    },
    [hoveredIndex, onHoverChange],
  );

  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready",
    revealSignature,
  );

  const seriesFor = React.useCallback(
    (key: string) => series.find((s) => s.key === key),
    [series],
  );
  const context: CartesianChartContextValue = {
    activeIndex,
    bandWidth: category.bandWidth,
    categoryAt: category.at,
    categoryPixel: category.pixel,
    chartId,
    data: rows,
    format,
    height: measuredHeight,
    innerHeight,
    innerWidth,
    margin,
    motion,
    orientation,
    overlay,
    plotClipId: `${chartId}-plot`,
    reserveXAxisLines,
    revealClipId: `${chartId}-reveal`,
    revealProgress,
    series,
    seriesFor,
    setActiveIndex,
    stacked,
    stackOf,
    stackOffset,
    status,
    toPixel,
    valueOf: valueOfRaw,
    valueScale,
    width,
    xDataKey,
    xKind,
    xValues,
    yAxisIds,
  };

  // Pointer: nearest row along the category axis.
  const positions = React.useMemo(
    () => rows.map((_, i) => category.at(i)),
    [rows, category],
  );
  const nearest = React.useCallback(
    (pixel: number) => {
      let best: number | null = null;
      let bestDistance = Number.POSITIVE_INFINITY;
      positions.forEach((p, i) => {
        const d = Math.abs(p - pixel);
        if (Number.isFinite(p) && d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      return best;
    },
    [positions],
  );
  const onPointerMove = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const pixel =
      orientation === "vertical"
        ? event.clientX - rect.left
        : event.clientY - rect.top;
    setActiveIndex(nearest(pixel));
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndexForKey(
      event.key,
      activeIndex,
      rows.length,
      orientation === "vertical" ? "horizontal" : "vertical",
    );
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActiveIndex(next);
  };

  const announcement = React.useMemo(() => {
    if (activeIndex === null || !rows[activeIndex]) {
      return "";
    }
    if (options.announceValues) {
      const read = options
        .announceValues(rows[activeIndex] as ChartDatum)
        .map(
          ({ label: valueLabel, value }) =>
            `${valueLabel} ${value === null ? "–" : format.value(value)}`,
        )
        .join(", ");
      return messages.activePoint(format.xLong(xValues[activeIndex]), read);
    }
    const values = series
      .filter((s) => !s.hideFromTooltip)
      .map((s) => {
        if (s.kind === "band") {
          const [upper, lower] = s.extentKeys;
          const hi = valueOfRaw(upper, activeIndex);
          const lo = valueOfRaw(lower, activeIndex);
          // A band that does not cover this row is left out rather than read as missing.
          return lo === null || hi === null
            ? null
            : `${s.name} ${format.value(lo)} – ${format.value(hi)}`;
        }
        const v = valueOfRaw(s.key, activeIndex);
        return `${s.name} ${v === null ? "–" : format.value(v)}`;
      })
      .filter((text): text is string => text !== null)
      .join(", ");
    return messages.activePoint(format.xLong(xValues[activeIndex]), values);
  }, [
    activeIndex,
    rows,
    series,
    valueOfRaw,
    format,
    xValues,
    messages,
    options.announceValues,
  ]);

  const elements = flattenChartChildren(children);
  const before = elements.filter(
    (el) => chartRoleOf(el)?.layer === "html-before",
  );
  const after = elements.filter(
    (el) => chartRoleOf(el)?.layer === "html-after",
  );
  const svgChildren = elements.filter((el) => {
    const layer = chartRoleOf(el)?.layer;
    return layer === undefined || layer === "svg";
  });

  const sizeStyle: React.CSSProperties =
    height === undefined ? { aspectRatio } : { height };
  const label = ariaLabel ?? messages.chart;

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <CartesianChartProvider value={context}>
        <div
          {...props}
          data-slot="chart"
          data-chart={name}
          data-status={status}
          className={cn("relative flex w-full flex-col gap-3", className)}
          style={{ ...style }}
        >
          <ChartSummary id={summaryId}>{summary}</ChartSummary>
          {before}
          <div
            ref={containerRef}
            className="relative w-full"
            style={{ ...sizeStyle }}
          >
            {status === "ready" ? (
              <div
                role={
                  interactive ||
                  elements.some((el) => chartRoleOf(el)?.hasControls)
                    ? "group"
                    : "img"
                }
                aria-label={label}
                aria-describedby={
                  [summary ? summaryId : null, interactive ? hintId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                aria-roledescription={interactive ? messages.chart : undefined}
                tabIndex={interactive && rows.length ? 0 : undefined}
                onKeyDown={interactive ? onKeyDown : undefined}
                onBlur={interactive ? () => setActiveIndex(null) : undefined}
                className={cn(
                  "absolute inset-0 rounded-lg",
                  interactive && CHART_FOCUS_RING,
                )}
              >
                <svg
                  width={width}
                  height={measuredHeight}
                  className="block overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id={context.revealClipId}>
                      {orientation === "vertical" ? (
                        <rect
                          x={-2}
                          y={-margin.top}
                          width={(innerWidth + 4) * revealProgress}
                          height={measuredHeight}
                        />
                      ) : (
                        <rect
                          x={-margin.left}
                          y={-2}
                          width={
                            (innerWidth + margin.left + 4) * revealProgress
                          }
                          height={innerHeight + 4}
                        />
                      )}
                    </clipPath>
                    <clipPath id={context.plotClipId}>
                      <rect
                        x={0}
                        y={-margin.top}
                        width={innerWidth}
                        height={innerHeight + margin.top}
                      />
                    </clipPath>
                  </defs>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    {svgChildren}
                    {interactive && rows.length > 0 && (
                      <rect
                        data-slot="chart-hit-area"
                        x={0}
                        y={0}
                        width={innerWidth}
                        height={innerHeight}
                        fill="transparent"
                        onPointerMove={onPointerMove}
                        onPointerDown={onPointerMove}
                        {...chartPointerExit(() => setActiveIndex(null))}
                      />
                    )}
                  </g>
                </svg>
                <div
                  ref={setOverlay}
                  data-slot="chart-overlay"
                  className="pointer-events-none absolute inset-0"
                />
                {interactive ? (
                  <>
                    <p id={hintId} className="sr-only">
                      {messages.keyboardHint}
                    </p>
                    <ChartLiveRegion>{announcement}</ChartLiveRegion>
                  </>
                ) : null}
              </div>
            ) : (
              <ChartState
                status={status}
                onRetry={onRetry}
                shape={skeleton}
                aria-label={status === "loading" ? loadingLabel : undefined}
              />
            )}
          </div>
          {after}
        </div>
      </CartesianChartProvider>
    </MotionConfig>
  );
}
