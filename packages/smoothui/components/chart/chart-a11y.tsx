"use client";

import * as React from "react";
import type { ChartAnnotationMessages } from "./chart-annotation-shared";
import { type ChartMessages, chartMessages } from "./chart-messages";

/** Every string a root can replace: the shared chart strings and the annotation ones. */
export type ChartMessagesInput = Partial<ChartMessages> &
  Partial<ChartAnnotationMessages>;

/** Accessibility props every chart root shares. */
export interface ChartA11yProps {
  /** Replaces any of the English strings (keyboard hint, announcement, states). */
  messages?: ChartMessagesInput;
  /** What the chart shows, in a sentence, for assistive technology. Linked with `aria-describedby`. */
  summary?: string;
}

const ChartMessagesContext = React.createContext<ChartMessages>(chartMessages);

/** Gives every part inside it the chart strings, with `messages` merged over the English defaults. */
export function ChartMessagesProvider({
  messages,
  children,
}: {
  messages?: ChartMessagesInput;
  children?: React.ReactNode;
}) {
  const merged = React.useMemo<ChartMessages>(
    () => (messages ? { ...chartMessages, ...messages } : chartMessages),
    [messages],
  );
  return (
    <ChartMessagesContext.Provider value={merged}>
      {children}
    </ChartMessagesContext.Provider>
  );
}

/** The chart strings: the English defaults, or the ones a root received through `messages`. */
export function useChartMessages(): ChartMessages {
  return React.useContext(ChartMessagesContext);
}

/** A lifted finger also leaves the plot. Keep a tapped value until blur. */
export function chartPointerExit(clear?: () => void) {
  if (!clear) {
    return {};
  }
  return {
    onPointerCancel: clear,
    onPointerLeave(event: React.PointerEvent) {
      if (event.pointerType !== "touch") {
        clear();
      }
    },
  };
}

/** Visually hidden text that says what a chart shows. */
export function ChartSummary({
  id,
  children,
}: {
  id: string;
  children?: React.ReactNode;
}) {
  if (!children) {
    return null;
  }
  return (
    <p id={id} className="sr-only">
      {children}
    </p>
  );
}

/**
 * The polite live region of an interactive chart: one sentence for the point the keyboard is on. It exists before its
 * text changes, so the first announcement is read.
 */
export function ChartLiveRegion({ children }: { children?: React.ReactNode }) {
  return (
    <p
      data-slot="chart-live-region"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {children}
    </p>
  );
}

/** Index after a key press on an interactive plot, or undefined when the key is not a navigation key. */
export function nextIndexForKey(
  key: string,
  current: number | null,
  count: number,
  orientation: "horizontal" | "vertical" = "horizontal",
): number | null | undefined {
  if (count <= 0) {
    return;
  }
  const forward = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  const backward = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
  if (key === forward) {
    return current === null ? 0 : Math.min(count - 1, current + 1);
  }
  if (key === backward) {
    return current === null ? count - 1 : Math.max(0, current - 1);
  }
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return count - 1;
  }
  if (key === "Escape") {
    return null;
  }
}

/** Focus ring of an interactive plot: the SmoothUI 3px ring. */
export const CHART_FOCUS_RING = "outline-none focus-ring";
