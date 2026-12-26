"use client";

import {
  CHART_FOCUS_RING,
  ChartLiveRegion,
  type ChartSkeletonShape,
  ChartState,
  type ChartStatus,
  ChartSummary,
  chartRoleOf,
  flattenChartChildren,
  useChartId,
  useChartMessages,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import * as React from "react";

/** Children of a flow chart root split by the layer they declared with `withChartRole`. */
export function splitFlowChildren(children: React.ReactNode) {
  const elements = flattenChartChildren(children);
  return {
    after: elements.filter((el) => chartRoleOf(el)?.layer === "html-after"),
    before: elements.filter((el) => chartRoleOf(el)?.layer === "html-before"),
    elements,
    svg: elements.filter((el) => {
      const layer = chartRoleOf(el)?.layer;
      return layer === undefined || layer === "svg";
    }),
  };
}

export interface FlowChartFrameProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  after?: React.ReactNode;
  announcement: string;
  before?: React.ReactNode;
  /** Ref of the measured box. */
  containerRef: React.RefObject<HTMLDivElement | null>;
  /** Something to explore; without it the plot takes no focus stop. */
  hasItems: boolean;
  height: number;
  /** HTML drawn above the SVG inside the plot box (labels). */
  html?: React.ReactNode;
  /** Plot is a focusable group with keyboard exploration. */
  interactive: boolean;
  keyboardHint: string;
  loadingLabel?: string;
  /** Written to `data-chart`. */
  name: string;
  /** Called with the HTML layer above the SVG (tooltips portal into it). */
  onOverlay: (node: HTMLDivElement | null) => void;
  onPlotBlur?: () => void;
  onPlotKeyDown?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  onRetry?: () => void;
  sizeStyle: React.CSSProperties;
  skeleton: ChartSkeletonShape;
  status: ChartStatus;
  summary?: string;
  /** SVG content, already translated by the caller. */
  svg: React.ReactNode;
  width: number;
}

/**
 * The outer element, the states, the focusable plot, the keyboard hint and the live region shared by the heatmap,
 * funnel and sankey roots. Each root computes its own layout and passes the SVG.
 */
export function FlowChartFrame({
  name,
  status,
  onRetry,
  loadingLabel,
  skeleton,
  summary,
  interactive,
  hasItems,
  keyboardHint,
  announcement,
  onPlotKeyDown,
  onPlotBlur,
  containerRef,
  onOverlay,
  sizeStyle,
  width,
  height,
  before,
  after,
  svg,
  html,
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: FlowChartFrameProps) {
  const messages = useChartMessages();
  const summaryId = useChartId("chart-summary");
  const hintId = useChartId("chart-hint");
  const label = ariaLabel ?? messages.chart;
  return (
    <div
      {...props}
      className={cn("relative flex w-full flex-col gap-3", className)}
      data-chart={name}
      data-slot="chart"
      data-status={status}
      style={{ ...style }}
    >
      <ChartSummary id={summaryId}>{summary}</ChartSummary>
      {before}
      <div
        className="relative w-full"
        ref={containerRef}
        style={{ ...sizeStyle }}
      >
        {status === "ready" ? (
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot is a keyboard group that announces the active item.
          <div
            aria-describedby={
              [summary ? summaryId : null, interactive ? hintId : null]
                .filter(Boolean)
                .join(" ") || undefined
            }
            aria-label={label}
            aria-roledescription={interactive ? messages.chart : undefined}
            className={cn(
              "absolute inset-0 rounded-md",
              interactive && CHART_FOCUS_RING,
            )}
            onBlur={interactive ? onPlotBlur : undefined}
            onKeyDown={interactive ? onPlotKeyDown : undefined}
            role={interactive ? "group" : "img"}
            tabIndex={interactive && hasItems ? 0 : undefined}
          >
            <svg
              aria-hidden="true"
              className="block overflow-visible"
              height={height}
              width={width}
            >
              <rect
                data-slot="chart-plane"
                fill="none"
                height={height}
                pointerEvents="none"
                width={width}
              />
              {svg}
            </svg>
            {html}
            <div
              className="pointer-events-none absolute inset-0"
              data-slot="chart-overlay"
              ref={onOverlay}
            />
            {interactive ? (
              <>
                <p className="sr-only" id={hintId}>
                  {keyboardHint}
                </p>
                <ChartLiveRegion>{announcement}</ChartLiveRegion>
              </>
            ) : null}
          </div>
        ) : (
          <ChartState
            aria-label={status === "loading" ? loadingLabel : undefined}
            onRetry={onRetry}
            shape={skeleton}
            status={status}
          />
        )}
      </div>
      {after}
    </div>
  );
}

/** Classes of the tooltip panel of every flow chart: the SmoothUI floating surface. */
export function useFlowTooltipClassName(className?: string) {
  return cn(
    "overlay-surface absolute top-0 left-0 z-10 min-w-36 max-w-64 rounded-md bg-popover px-3 py-2 text-popover-foreground text-xs",
    className,
  );
}

/** Keeps the last non-null value visible for `delay` ms after it turns null (tooltip grace period). */
export function useRetained<T>(value: T | null, delay: number): T | null {
  const [retained, setRetained] = React.useState<T | null>(value);
  if (value === null ? delay <= 0 && retained !== null : value !== retained) {
    setRetained(value);
  }
  React.useEffect(() => {
    if (value !== null || delay <= 0) {
      return;
    }
    const timer = setTimeout(() => setRetained(null), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return value ?? (delay <= 0 ? null : retained);
}

/** Width a label of `text` takes at text-xs, estimated without layout (jsdom has none). */
export function estimateLabelWidth(text: string) {
  return Math.ceil(text.length * 6.6);
}
