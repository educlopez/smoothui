"use client";

import type { ChartMessages } from "@repo/smoothui/components/chart";
import {
  CHART_FOCUS_RING,
  type ChartA11yProps,
  type ChartFormatProps,
  type ChartFormatters,
  ChartLiveRegion,
  type ChartMessagesInput,
  ChartMessagesProvider,
  type ChartMotion,
  type ChartSkeletonShape,
  ChartState,
  type ChartStatus,
  type ChartStatusProps,
  ChartSummary,
  chartPointerExit,
  flattenChartChildren,
  nextIndexForKey,
  parseAspectRatio,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { MotionConfig, useReducedMotion } from "motion/react";
import * as React from "react";
import { type PolarChartMessages, usePolarMessages } from "./polar-messages";
import type { RadialChartMessages } from "./radial-messages";

/** Every string a polar root can replace: the shared chart strings plus the polar and radial ones. */
export type PolarMessagesInput = ChartMessagesInput &
  Partial<PolarChartMessages> &
  Partial<RadialChartMessages>;

/** Accessibility props of a polar root: `messages` also takes the polar strings. */
export interface PolarA11yProps extends Omit<ChartA11yProps, "messages"> {
  /** Replaces any of the English strings (keyboard hints, centre label, states, announcements). */
  messages?: PolarMessagesInput;
}

/**
 * Wraps a polar root so its `messages` prop reaches every part through the chart messages context. The root's hooks
 * run inside the provider, so `usePolarMessages` and `useRadialMessages` see the overrides.
 */
export function withPolarMessages<P extends { messages?: PolarMessagesInput }>(
  Root: React.ComponentType<P>,
): React.FC<P> {
  function PolarMessagesRoot(props: P) {
    return (
      <ChartMessagesProvider messages={props.messages}>
        <Root {...props} />
      </ChartMessagesProvider>
    );
  }
  return PolarMessagesRoot;
}

/** Props every part-to-whole and polar root (PieChart, RingChart, RadarChart, SunburstChart) shares. */
export interface PolarRootProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    Pick<ChartFormatProps, "valueFormat" | "formatValue" | "locale">,
    ChartStatusProps,
    PolarA11yProps {
  /** CSS aspect ratio such as `"1 / 1"`, used when `size` and `height` are unset. Defaults to `"1 / 1"`. */
  aspectRatio?: string;
  children?: React.ReactNode;
  /** Fixed height in pixels; the width follows the container and the chart is centred. */
  height?: number;
  /** The active item (slice, ring, series, segment), when controlled. */
  hoveredIndex?: number | null;
  /** Turn off pointer and keyboard exploration. Defaults to true. */
  interactive?: boolean;
  /** Called when the pointer or the keyboard changes the active item. */
  onHoverChange?: (index: number | null) => void;
  /** Fixed width and height in pixels. Unset, the chart follows its container: `height`, else `aspectRatio`. */
  size?: number;
}

/** Where a polar child draws: inside the SVG (default), over it as HTML, or above or below the plot. */
export type PolarLayer = "svg" | "overlay" | "before" | "after";

export type PolarLayerComponent<P> = React.FC<P> & { polarLayer?: PolarLayer };

/** Marks a component with the layer it draws in. Returns the same component. */
export function withPolarLayer<P>(
  component: React.FC<P>,
  layer: PolarLayer,
): PolarLayerComponent<P> {
  const marked = component as PolarLayerComponent<P>;
  marked.polarLayer = layer;
  return marked;
}

function layerOf(element: React.ReactElement): PolarLayer {
  const type = element.type as { polarLayer?: PolarLayer };
  return (
    (typeof type === "function" || typeof type === "object"
      ? type?.polarLayer
      : undefined) ?? "svg"
  );
}

/** True when a child of the given component type is among `children` (through fragments). */
export function hasPolarChild(
  children: React.ReactNode,
  type: unknown,
): boolean {
  return flattenChartChildren(children).some((el) => el.type === type);
}

export interface PolarFrameState {
  chartId: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  format: ChartFormatters;
  height: number;
  hintId: string;
  messages: ChartMessages & PolarChartMessages;
  motion: ChartMotion;
  sizeStyle: React.CSSProperties;
  summaryId: string;
  width: number;
}

/** Measures the plot box and gathers the shared helpers of a polar root. */
export function usePolarFrame(
  name: string,
  options: {
    size?: number;
    height?: number;
    aspectRatio?: string;
    revealMs?: number;
    locale?: string;
    valueFormat?: ChartFormatProps["valueFormat"];
    formatValue?: ChartFormatProps["formatValue"];
  },
): PolarFrameState {
  const {
    size,
    height,
    aspectRatio = "1 / 1",
    revealMs,
    locale,
    valueFormat,
    formatValue,
  } = options;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const fixedHeight = size ?? height;
  const ratio = parseAspectRatio(aspectRatio);
  const measured = useChartDimensions(containerRef, {
    aspectRatio: ratio,
    height: fixedHeight,
  });
  const width = size ?? measured.width;
  const motion = useChartMotion({ revealMs });
  const format = useChartFormat({ formatValue, locale, valueFormat });
  const messages = usePolarMessages();
  const chartId = useChartId(name);
  let sizeStyle: React.CSSProperties = { aspectRatio };
  if (size !== undefined) {
    sizeStyle = { height: size, width: size };
  } else if (height !== undefined) {
    sizeStyle = { height };
  }
  return {
    chartId,
    containerRef,
    format,
    height: measured.height,
    hintId: `${chartId}-hint`,
    messages,
    motion,
    sizeStyle,
    summaryId: `${chartId}-summary`,
    width,
  };
}

/** Active index that is controlled by `hoveredIndex` or kept inside, reporting every change. */
export function useActiveIndex(
  hoveredIndex: number | null | undefined,
  onHoverChange: ((index: number | null) => void) | undefined,
): [number | null, (index: number | null) => void] {
  const [inner, setInner] = React.useState<number | null>(null);
  const active = hoveredIndex === undefined ? inner : hoveredIndex;
  const set = React.useCallback(
    (index: number | null) => {
      if (hoveredIndex === undefined) {
        setInner(index);
      }
      onHoverChange?.(index);
    },
    [hoveredIndex, onHoverChange],
  );
  return [active, set];
}

/** Vertical arrows read as their horizontal twins around a circle. */
const POLAR_KEY_MAP: Record<string, string> = {
  ArrowDown: "ArrowRight",
  ArrowUp: "ArrowLeft",
};

/**
 * Next index for a key on a list of items drawn around a circle: right and down move forward, left and up back,
 * Home and End jump, Escape clears. Undefined when the key does not navigate.
 */
export function nextPolarIndex(
  key: string,
  current: number | null,
  count: number,
): number | null | undefined {
  const mapped = POLAR_KEY_MAP[key] ?? key;
  return nextIndexForKey(mapped, current, count);
}

/**
 * The frame of a polar chart: the outer element, the summary, the state in place of the plot, the focusable group,
 * the SVG with its children centred, the HTML overlay and the live region. Children are sorted by `withPolarLayer`.
 */
export function PolarFrame({
  frame,
  name,
  status,
  onRetry,
  loadingLabel,
  summary,
  skeleton = "disc",
  interactive,
  focusable,
  hint,
  announcement,
  onKeyDown,
  onPointerLeave,
  className,
  style,
  children,
  messages: _messages,
  "aria-label": ariaLabel,
  ...props
}: Omit<React.ComponentProps<"div">, "onKeyDown" | "onPointerLeave"> &
  PolarA11yProps & {
    frame: PolarFrameState;
    name: string;
    status: ChartStatus;
    onRetry?: () => void;
    loadingLabel?: string;
    skeleton?: ChartSkeletonShape;
    interactive: boolean;
    /** Has items to move between. */
    focusable: boolean;
    hint: string;
    announcement: string;
    onKeyDown?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
    onPointerLeave?: () => void;
  }) {
  const {
    containerRef,
    width,
    height,
    sizeStyle,
    summaryId,
    hintId,
    messages,
  } = frame;
  const elements = flattenChartChildren(children);
  const before = elements.filter((el) => layerOf(el) === "before");
  const after = elements.filter((el) => layerOf(el) === "after");
  const overlay = elements.filter((el) => layerOf(el) === "overlay");
  const svgChildren = elements.filter((el) => layerOf(el) === "svg");
  const label = ariaLabel ?? messages.chart;
  const reducedMotion = useReducedMotion() === true;
  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        {...props}
        data-slot="chart"
        data-chart={name}
        data-status={status}
        className={cn(
          "relative flex w-full flex-col items-center gap-3",
          className,
        )}
        style={{ ...style }}
      >
        <ChartSummary id={summaryId}>{summary}</ChartSummary>
        {status === "ready" && before}
        <div
          ref={containerRef}
          className="relative w-full max-w-full"
          style={{ ...sizeStyle }}
        >
          {status === "ready" ? (
            <div
              role={interactive ? "group" : "img"}
              aria-label={label}
              aria-describedby={
                [summary ? summaryId : null, interactive ? hintId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-roledescription={interactive ? messages.chart : undefined}
              tabIndex={interactive && focusable ? 0 : undefined}
              onKeyDown={interactive ? onKeyDown : undefined}
              onBlur={interactive ? onPointerLeave : undefined}
              {...chartPointerExit(interactive ? onPointerLeave : undefined)}
              className={cn(
                "absolute inset-0 rounded-md",
                interactive && CHART_FOCUS_RING,
              )}
            >
              <svg
                width={width}
                height={height}
                className="block overflow-visible"
                aria-hidden="true"
              >
                <rect
                  data-slot="chart-plane"
                  width={width}
                  height={height}
                  fill="none"
                  pointerEvents="none"
                />
                <g transform={`translate(${width / 2},${height / 2})`}>
                  {svgChildren}
                </g>
              </svg>
              {overlay.length > 0 && (
                <div
                  data-slot="chart-overlay"
                  className="pointer-events-none absolute inset-0"
                >
                  {overlay}
                </div>
              )}
              {interactive ? (
                <>
                  <p id={hintId} className="sr-only">
                    {hint}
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
        {status === "ready" && after}
      </div>
    </MotionConfig>
  );
}

/** A transition for hover emphasis that is instant under reduced motion (the chart's, or `reduced` from a part). */
export function hoverTransition(motion: ChartMotion, reduced = false) {
  return motion.reduced || reduced
    ? { duration: 0 }
    : { duration: motion.hover.duration, ease: motion.hover.ease };
}

/**
 * Converts an angle (0 at 12 o'clock, clockwise, radians) and a radius to x and y around the centre.
 * Rounded to thousandths: Node and the browser can disagree on the last digit of a sine, which breaks
 * hydration of a server-rendered chart.
 */
export function polarPoint(
  angle: number,
  radius: number,
): { x: number; y: number } {
  return {
    x: roundCoordinate(Math.sin(angle) * radius),
    y: roundCoordinate(-Math.cos(angle) * radius),
  };
}

/**
 * Text anchor of a label placed around a circle: `start` on the right, `end` on the left and `middle` near the top
 * and bottom, where `sin` is the sine of the label's angle and `threshold` the width of the middle band.
 */
export function polarTextAnchor(
  sin: number,
  threshold = 0.3,
): "start" | "end" | "middle" {
  if (sin > threshold) {
    return "start";
  }
  if (sin < -threshold) {
    return "end";
  }
  return "middle";
}

/** A coordinate rounded to thousandths of a pixel, the precision d3-shape writes paths with. */
function roundCoordinate(value: number): number {
  return Math.round(value * 1000) / 1000 || 0;
}

/** A share of a total as a locale percentage, such as "42.5%" in en-US. */
export function formatShare(
  value: number,
  total: number,
  locale: string,
): string {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(pct / 100);
}
