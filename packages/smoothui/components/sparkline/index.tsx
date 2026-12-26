"use client";

import {
  CHART_CHROME,
  CHART_FOCUS_RING,
  type ChartColor,
  type ChartFormatProps,
  ChartLiveRegion,
  areaPath as chartAreaPath,
  chartColorAlpha,
  chartColorVar,
  linePath as chartLinePath,
  chartMessages,
  chartPointerExit,
  nextIndexForKey,
  resolveCurve,
  type SeriesPoint,
  useChartFormat,
  useChartId,
  useChartMotion,
  useTweenedNumbers,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSparklineWidth } from "./sparkline-resize";

/** A numeric field of each row, or a function that reads the value. */
export type SparklineAccessor<T> =
  | (keyof T & string)
  | ((datum: T, index: number) => number);

export type SparklinePadding =
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

/** Strings a sparkline announces. Override any of them through `messages`. */
export interface SparklineMessages {
  /** Keyboard exploration instructions for a non-empty interactive chart. */
  keyboardHint?: string;
  /** Announced as the hovered point changes, e.g. "Point 3 of 12: $4,200". */
  point: (position: number, total: number, value: string) => string;
}

export const sparklineMessages: SparklineMessages = {
  keyboardHint: chartMessages.keyboardHint,
  point: (position, total, value) => `Point ${position} of ${total}: ${value}`,
};

/** Props the three sparklines share. */
export interface SparklineBaseProps<T>
  extends
    Omit<ComponentPropsWithRef<"div">, "children" | "color" | "aria-label">,
    Pick<ChartFormatProps, "valueFormat" | "formatValue"> {
  /** Play the enter wipe and morph to new data. Defaults to true. */
  animate?: boolean;
  /** Enter duration in milliseconds. Defaults to the chart reveal intent. */
  animationDuration?: number;
  /** What the sparkline shows, for assistive technology. Required: a sparkline has no visible title. */
  "aria-label": string;
  /** Role of the series. Defaults to `chart-1`. */
  color?: ChartColor;
  /** Hover guide line. Defaults to `dashed`. */
  crosshair?: "dashed" | "solid" | "gradient" | false;
  /** Rows to plot. */
  data: T[];
  /** Numeric field or accessor. */
  dataKey: SparklineAccessor<T>;
  /** Morph to new data in milliseconds; 0 snaps. Defaults to the chart replace intent. */
  dataTransitionDuration?: number;
  /** Dot on the hovered point. Defaults to true. */
  dot?: boolean;
  /** Height in pixels. Defaults to 32. */
  height?: number;
  /** Hovered point when controlled. */
  hoverIndex?: number | null;
  /** Glide the crosshair and dot between points. Defaults to true. */
  hoverTransition?: boolean;
  /** Opacity of the series (or the other bars) while one point is hovered. Defaults to 0.5 (0.4 for bars). */
  inactiveOpacity?: number;
  /** Follow the pointer and the arrow keys. Defaults to true. */
  interactive?: boolean;
  /** Override the announced strings. */
  messages?: Partial<SparklineMessages>;
  /** Called when the hovered point changes, with its row. */
  onHoverChange?: (index: number | null, datum: T | null) => void;
  /** Inner padding in pixels. Defaults to 4 (2 for bars). */
  padding?: SparklinePadding;
  /** Fade the series and highlight the hovered point. Defaults to true. */
  showHighlight?: boolean;
  /** Fixed width in pixels; omit it to fill the parent. */
  width?: number;
  /** Value domain; either end left undefined follows the data. */
  yDomain?: [number | undefined, number | undefined];
}

/**
 * A line without axes for a trend inside a table cell, a card or a sentence, with a crosshair and the value announced
 * as the pointer or the arrow keys move.
 */
export interface LineSparklineProps<T> extends SparklineBaseProps<T> {
  /** Interpolation. Defaults to `monotone`. */
  curve?: "linear" | "monotone" | "natural" | "step";
  /** Dot on the last point while nothing is hovered. Defaults to false. */
  endDot?: boolean;
  /** Line width in pixels. Defaults to 1.5. */
  strokeWidth?: number;
}

/** A filled sparkline: a trend whose volume matters, read at a glance next to its number. */
export interface AreaSparklineProps<T> extends LineSparklineProps<T> {
  /** `gradient` fades to transparent at the bottom; `solid` is flat. Defaults to `gradient`. */
  fill?: "gradient" | "solid";
  /** Peak fill opacity. Defaults to 0.3. */
  fillOpacity?: number;
}

/** Small bars without axes for a short count series, such as daily events. */
export interface BarSparklineProps<T> extends SparklineBaseProps<T> {
  /** Gap between bars in pixels. Defaults to 2. */
  barGap?: number;
  /** Corner radius away from the baseline. Defaults to 1. */
  barRadius?: number;
}

type Kind = "line" | "area" | "bar";

type AnyProps<T> = AreaSparklineProps<T> &
  BarSparklineProps<T> & { kind: Kind };

interface Bar {
  defined: boolean;
  i: number;
  w: number;
  x: number;
  y: number;
  y0: number;
}

function resolvePadding(padding: SparklinePadding) {
  if (typeof padding === "number") {
    return { bottom: padding, left: padding, right: padding, top: padding };
  }
  return {
    bottom: padding.bottom ?? 0,
    left: padding.left ?? 0,
    right: padding.right ?? 0,
    top: padding.top ?? 0,
  };
}

function readValue<T>(
  datum: T,
  index: number,
  accessor: SparklineAccessor<T>,
): number {
  const raw =
    typeof accessor === "function"
      ? accessor(datum, index)
      : (datum as Record<string, unknown>)?.[accessor];
  // A missing value is a gap, as in the chart core; `Number(null)` would draw it at zero.
  if (raw === null || raw === undefined || raw === "") {
    return Number.NaN;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : Number.NaN;
}

function barPath({ x, w, y, y0 }: Bar, radius: number): string {
  const top = Math.min(y, y0);
  const h = Math.abs(y0 - y);
  const r = Math.max(0, Math.min(radius, w / 2, h));
  if (r === 0) {
    return `M${x},${top}h${w}v${h}h${-w}Z`;
  }
  if (y <= y0) {
    return `M${x},${top + h}V${top + r}Q${x},${top} ${x + r},${top}H${x + w - r}Q${x + w},${top} ${x + w},${top + r}V${top + h}Z`;
  }
  return `M${x},${top}V${top + h - r}Q${x},${top + h} ${x + r},${top + h}H${x + w - r}Q${x + w},${top + h} ${x + w},${top + h - r}V${top}Z`;
}

const barsPath = (bars: Bar[], radius: number) =>
  bars.map((bar) => barPath(bar, radius)).join("");

function valueDomain(
  raw: number[],
  kind: Kind,
  yDomain: SparklineBaseProps<unknown>["yDomain"],
): [number, number] {
  const finite = raw.filter(Number.isFinite);
  let lo = yDomain?.[0] ?? (finite.length ? Math.min(...finite) : 0);
  let hi = yDomain?.[1] ?? (finite.length ? Math.max(...finite) : 1);
  if (kind === "bar") {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (lo === hi) {
    return [lo - 1, hi + 1];
  }
  return [lo, hi];
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one render for three mark kinds keeps scales, hover and reveal in one place.
function SparklineBase<T>({
  kind,
  data,
  dataKey,
  width: fixedWidth,
  height = 32,
  color = "chart-1",
  strokeWidth = 1.5,
  curve = "monotone",
  endDot = false,
  showHighlight = true,
  inactiveOpacity,
  padding,
  yDomain,
  animate = true,
  animationDuration,
  dataTransitionDuration,
  crosshair = "dashed",
  dot = true,
  hoverTransition = true,
  interactive = true,
  hoverIndex,
  onHoverChange,
  fill = "gradient",
  fillOpacity = 0.3,
  barGap = 2,
  barRadius = 1,
  valueFormat,
  formatValue,
  messages,
  className,
  style,
  ref,
  ...props
}: AnyProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);
  const width = useSparklineWidth(containerRef, fixedWidth);
  const motionValues = useChartMotion({
    replaceMs: dataTransitionDuration,
    revealMs: animationDuration,
  });
  const format = useChartFormat({ formatValue, valueFormat });
  const strings = { ...sparklineMessages, ...messages };
  const id = useChartId("sparkline");

  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const raw = useMemo(
    () => rows.map((d, i) => readValue(d, i, dataKey)),
    [rows, dataKey],
  );
  const values = useTweenedNumbers(
    raw,
    animate ? motionValues.replace : { ...motionValues.replace, duration: 0 },
  );
  const n = raw.length;

  const pad = resolvePadding(padding ?? (kind === "bar" ? 2 : 4));
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = Math.max(0, height - pad.top - pad.bottom);
  const [lo, hi] = valueDomain(raw, kind, yDomain);
  const y = (v: number) => pad.top + ((hi - v) / (hi - lo)) * innerH;
  const slot = n > 0 ? innerW / n : innerW;
  const x = (i: number) =>
    kind === "bar"
      ? pad.left + i * slot + slot / 2
      : pad.left + (n > 1 ? (i * innerW) / (n - 1) : innerW / 2);

  const [innerHover, setInnerHover] = useState<number | null>(null);
  const hovered = hoverIndex === undefined ? innerHover : hoverIndex;
  const setHovered = (index: number | null) => {
    if (index === hovered) {
      return;
    }
    setInnerHover(index);
    onHoverChange?.(index, index === null ? null : (rows[index] ?? null));
  };

  const floor = pad.top + innerH;
  const points: SeriesPoint[] = values.map((v, i) => ({
    defined: Number.isFinite(raw[i]),
    x: x(i),
    y: y(Number.isFinite(v) ? v : (raw[i] ?? 0)),
    y0: floor,
  }));
  const curveFn = resolveCurve(curve);
  const lineD = kind === "bar" ? "" : chartLinePath(points, curveFn, false);
  const areaD = kind === "area" ? chartAreaPath(points, curveFn, false) : "";
  const baseline = y(Math.max(lo, Math.min(0, hi)));
  const barWidth = Math.max(1, slot - barGap);
  const bars: Bar[] = points.map((p, i) => ({
    defined: p.defined,
    i,
    w: barWidth,
    x: p.x - barWidth / 2,
    y: p.y,
    y0: baseline,
  }));

  const hovering = hovered !== null && hovered >= 0 && hovered < n;
  const paint = chartColorVar(color);
  const fadeTo = inactiveOpacity ?? (kind === "bar" ? 0.4 : 0.5);
  const emphasise = hovering && showHighlight && kind !== "bar";
  const seriesOpacity = emphasise ? fadeTo : 1;
  const segment =
    emphasise && hovered !== null
      ? chartLinePath(
          points.slice(Math.max(0, hovered - 1), Math.min(n, hovered + 2)),
          curveFn,
          false,
        )
      : "";
  const still = useReducedMotion() || motionValues.reduced;
  const glide = {
    duration: hoverTransition && !still ? motionValues.tooltip.duration : 0,
    ease: motionValues.tooltip.ease,
  };
  // Only the chart's hydration-safe preference may change the initial SVG.
  const reveal = animate && !motionValues.reduced;

  const onPointer = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!n) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let best = 0;
    for (let i = 1; i < n; i += 1) {
      if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) {
        best = i;
      }
    }
    setHovered(best);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const next = nextIndexForKey(event.key, hovered, n);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setHovered(next);
  };

  const announcement =
    hovering && hovered !== null
      ? strings.point(
          hovered + 1,
          n,
          Number.isFinite(raw[hovered]) ? format.value(raw[hovered]) : "–",
        )
      : "";
  const active = hovering && hovered !== null ? points[hovered] : undefined;
  const last = points.at(-1);
  const hint = interactive && n > 0 ? strings.keyboardHint : undefined;
  const hintId = `${id}-hint`;

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a keyboard group like the chart root; role is group when interactive. */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: arrow keys move the hovered point inside the group. */}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is group or img, both take aria-label. */}
      <div
        {...props}
        aria-describedby={
          [props["aria-describedby"], hint && hintId]
            .filter(Boolean)
            .join(" ") || undefined
        }
        aria-label={props["aria-label"]}
        className={cn(
          "relative block rounded-xs",
          fixedWidth === undefined && "w-full",
          interactive && CHART_FOCUS_RING,
          className,
        )}
        data-chart={`${kind}-sparkline`}
        data-hovered-index={hovering ? (hovered ?? undefined) : undefined}
        data-slot="chart"
        onBlur={interactive ? () => setHovered(null) : undefined}
        onKeyDown={interactive ? onKeyDown : undefined}
        ref={containerRef}
        role={interactive ? "group" : "img"}
        style={{ ...style, height, width: fixedWidth }}
        tabIndex={interactive && n ? 0 : undefined}
      >
        <svg
          aria-hidden="true"
          className="block overflow-visible"
          height={height}
          onPointerDown={interactive ? onPointer : undefined}
          {...chartPointerExit(
            interactive ? () => setHovered(null) : undefined,
          )}
          onPointerMove={interactive ? onPointer : undefined}
          width={width}
        >
          <defs>
            <clipPath id={`${id}-reveal`}>
              <motion.rect
                animate={{ scaleX: 1 }}
                data-part="reveal"
                height={height + strokeWidth * 4}
                initial={reveal ? { scaleX: 0 } : false}
                style={{ originX: 0 }}
                transition={{
                  duration: reveal ? motionValues.reveal.duration : 0,
                  ease: motionValues.reveal.ease,
                }}
                width={width + strokeWidth * 4}
                x={-strokeWidth * 2}
                y={-strokeWidth * 2}
              />
            </clipPath>
            {kind === "area" && fill === "gradient" ? (
              <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={paint} stopOpacity={fillOpacity} />
                <stop offset="1" stopColor={paint} stopOpacity={0} />
              </linearGradient>
            ) : null}
            {crosshair === "gradient" ? (
              <linearGradient id={`${id}-guide`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={paint} stopOpacity={0} />
                <stop offset="0.5" stopColor={paint} stopOpacity={0.8} />
                <stop offset="1" stopColor={paint} stopOpacity={0} />
              </linearGradient>
            ) : null}
          </defs>
          <g clipPath={`url(#${id}-reveal)`}>
            {kind === "bar" ? (
              <>
                <path
                  d={barsPath(
                    bars.filter(
                      (b) =>
                        b.defined &&
                        !(hovering && showHighlight && b.i === hovered),
                    ),
                    barRadius,
                  )}
                  data-mark="bars"
                  fill={paint}
                  opacity={hovering && showHighlight ? fadeTo : 1}
                />
                {hovering && showHighlight ? (
                  <path
                    d={barsPath(
                      bars.filter((b) => b.defined && b.i === hovered),
                      barRadius,
                    )}
                    data-mark="bar-active"
                    fill={paint}
                  />
                ) : null}
              </>
            ) : (
              <g opacity={seriesOpacity}>
                {kind === "area" ? (
                  <path
                    d={areaD}
                    data-mark="area"
                    fill={
                      fill === "gradient"
                        ? `url(#${id}-fill)`
                        : chartColorAlpha(color, fillOpacity)
                    }
                  />
                ) : null}
                <path
                  d={lineD}
                  data-mark="line"
                  fill="none"
                  stroke={paint}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={strokeWidth}
                />
              </g>
            )}
            {segment ? (
              <path
                d={segment}
                data-part="highlight"
                fill="none"
                stroke={paint}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={strokeWidth}
              />
            ) : null}
            {endDot && !hovering && kind !== "bar" && last ? (
              <circle
                cx={last.x}
                cy={last.y}
                fill={paint}
                r={strokeWidth + 1}
              />
            ) : null}
          </g>
          {active ? (
            <motion.g
              animate={{ x: active.x }}
              data-part="crosshair"
              initial={false}
              transition={glide}
            >
              {crosshair ? (
                <line
                  stroke={
                    crosshair === "gradient"
                      ? `url(#${id}-guide)`
                      : CHART_CHROME.crosshair
                  }
                  strokeDasharray={crosshair === "dashed" ? "2 2" : undefined}
                  strokeWidth={1}
                  x1={0}
                  x2={0}
                  y1={0}
                  y2={height}
                />
              ) : null}
              {dot && kind !== "bar" ? (
                <motion.circle
                  animate={{ cy: active.y }}
                  fill={paint}
                  initial={false}
                  r={strokeWidth + 1.5}
                  stroke={CHART_CHROME.surface}
                  strokeWidth={1.5}
                  transition={glide}
                />
              ) : null}
            </motion.g>
          ) : null}
        </svg>
        {hint ? (
          <span className="sr-only" id={hintId}>
            {hint}
          </span>
        ) : null}
        {interactive ? <ChartLiveRegion>{announcement}</ChartLiveRegion> : null}
      </div>
    </MotionConfig>
  );
}

/** A trend in one line, without axes: for a table cell, a stat card or a sentence. */
export function LineSparkline<T>(props: LineSparklineProps<T>) {
  return <SparklineBase<T> {...(props as AnyProps<T>)} kind="line" />;
}

/** A trend with a filled area under the line, without axes. */
export function AreaSparkline<T>(props: AreaSparklineProps<T>) {
  return <SparklineBase<T> {...(props as AnyProps<T>)} kind="area" />;
}

/** One small bar per row, without axes; bars always include zero and go below it for negative values. */
export function BarSparkline<T>(props: BarSparklineProps<T>) {
  return <SparklineBase<T> {...(props as AnyProps<T>)} kind="bar" />;
}

/**
 * Lifts the hovered point out of one or more sparklines: spread `sparklineProps` onto each (they then share one
 * crosshair) and read `index` or `datum` to show the value anywhere.
 */
export function useSparklineHover<T>() {
  const [state, setState] = useState<{
    index: number | null;
    datum: T | null;
  }>({ datum: null, index: null });
  const onHoverChange = useCallback(
    (index: number | null, datum: T | null) => setState({ datum, index }),
    [],
  );
  return {
    datum: state.datum,
    index: state.index,
    isHovering: state.index !== null,
    sparklineProps: { hoverIndex: state.index, onHoverChange },
  };
}

export default LineSparkline;
