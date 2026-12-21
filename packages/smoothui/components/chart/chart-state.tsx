"use client";

import { cn } from "@repo/smoothui-utils";
import { ChartNoAxesColumn, RotateCcw, TriangleAlert } from "lucide-react";
import type * as React from "react";
import { useChartMessages } from "./chart-a11y";

/** What a chart shows: its plot, or a state in the same frame. */
export type ChartStatus = "ready" | "loading" | "empty" | "error";

/** State props every chart root shares. */
export interface ChartStatusProps {
  /** Text read while the chart loads. Defaults to the `loading` message. */
  loadingLabel?: string;
  /** Called by the retry button of the error state. Without it the state shows no button. */
  onRetry?: () => void;
  /** `loading` draws shapes, `empty` says there is nothing to plot, `error` offers a retry. Defaults to `ready`. */
  status?: ChartStatus;
}

export type ChartSkeletonShape = "bars" | "disc" | "block" | "line" | "grid";

const BAR_SHAPES = [
  { height: "h-2/5", id: "a" },
  { height: "h-3/5", id: "b" },
  { height: "h-1/2", id: "c" },
  { height: "h-4/5", id: "d" },
  { height: "h-3/5", id: "e" },
  { height: "h-full", id: "f" },
  { height: "h-2/3", id: "g" },
];
const GRID_CELLS = Array.from({ length: 48 }, (_, i) => `cell-${i}`);
const SKELETON = "animate-pulse rounded-md bg-muted motion-reduce:animate-none";

/** Shapes only, like the plot they stand in for. No text: the live region carries the words. */
function ChartSkeleton({ shape }: { shape: ChartSkeletonShape }) {
  if (shape === "disc") {
    return (
      <div className="flex h-full w-full justify-center py-4">
        <div className={cn(SKELETON, "aspect-square h-full rounded-full")} />
      </div>
    );
  }
  if (shape === "grid") {
    return (
      <div className="grid h-full w-full grid-cols-12 gap-1 p-2">
        {GRID_CELLS.map((id) => (
          <div
            className={cn(SKELETON, "aspect-square w-full rounded-sm")}
            key={id}
          />
        ))}
      </div>
    );
  }
  if (shape === "bars") {
    return (
      <div className="flex h-full w-full items-end gap-2 px-2 pt-2 pb-6">
        {BAR_SHAPES.map(({ id, height }) => (
          <div
            className={cn(SKELETON, "flex-1 rounded-b-none", height)}
            key={id}
          />
        ))}
      </div>
    );
  }
  if (shape === "line") {
    return (
      <div className="flex h-full w-full flex-col justify-between gap-3 px-2 pt-2 pb-6">
        <svg
          aria-hidden="true"
          className="h-full w-full animate-pulse text-muted motion-reduce:animate-none"
          preserveAspectRatio="none"
          viewBox="0 0 100 40"
        >
          <path
            d="M0 30 C 10 26, 18 32, 28 22 S 46 14, 56 20 S 74 8, 84 12 S 96 6, 100 4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className={cn(SKELETON, "h-2 w-full")} />
      </div>
    );
  }
  return (
    <div className="flex h-full w-full items-end px-2 pt-2 pb-6">
      <div className={cn(SKELETON, "h-4/5 w-full rounded-lg")} />
    </div>
  );
}

/**
 * The state a chart draws in place of its plot, at the plot's own size, so switching between a state and the chart
 * never moves the page.
 */
export function ChartState({
  status,
  onRetry,
  shape = "block",
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: {
  status: Exclude<ChartStatus, "ready">;
  onRetry?: () => void;
  shape?: ChartSkeletonShape;
} & React.ComponentProps<"div">) {
  const messages = useChartMessages();
  return (
    <div
      {...props}
      aria-busy={status === "loading" ? true : undefined}
      className={cn("flex h-full w-full flex-col", className)}
      data-slot="chart-state"
      data-status={status}
      style={{ ...style }}
    >
      {status === "loading" ? (
        <>
          <ChartSkeleton shape={shape} />
          <p className="sr-only" role="status">
            {ariaLabel ?? messages.loading}
          </p>
        </>
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-lg border border-border border-dashed p-4 text-center"
          role={status === "error" ? "alert" : "status"}
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
            {status === "error" ? (
              <TriangleAlert aria-hidden="true" className="size-4" />
            ) : (
              <ChartNoAxesColumn aria-hidden="true" className="size-4" />
            )}
          </span>
          <p className="font-medium text-foreground text-sm">
            {status === "error" ? messages.error : messages.empty}
          </p>
          {status === "error" && onRetry ? (
            <button
              className="focus-ring state-transition inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 font-medium text-foreground text-sm outline-none hover:bg-muted"
              onClick={onRetry}
              type="button"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              {messages.retry}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
