"use client";

import { useChartFamilyMessages } from "@repo/smoothui/components/chart";
import { useMemo } from "react";

/**
 * Strings of the scatter, composed, candlestick, profit/loss, live line and sparkline charts. English defaults; the chart
 * root's `messages` prop overrides any of them by the same key.
 */
export interface ScatterFamilyMessages {
  close: string;
  high: string;
  /** Visually hidden text with the latest value of a live chart. */
  liveLatest: (value: string) => string;
  /** Accessible name of the button that stops a live chart. */
  livePause: string;
  /** Accessible name of the button that starts a live chart again. */
  livePlay: string;
  /** Label of the part of a profit/loss line below its baseline. */
  loss: string;
  low: string;
  /** Names of the four prices of a candle, for tooltips and announcements. */
  open: string;
  /** Label of the part of a profit/loss line above its baseline. */
  profit: string;
  /** Announcement of the point the keyboard or pointer is on in a sparkline. */
  sparklinePoint: (position: number, total: number, value: string) => string;
}

export const scatterFamilyMessages: ScatterFamilyMessages = {
  close: "Close",
  high: "High",
  liveLatest: (value) => `Latest value: ${value}`,
  livePause: "Pause live updates",
  livePlay: "Resume live updates",
  loss: "Loss",
  low: "Low",
  open: "Open",
  profit: "Profit",
  sparklinePoint: (position, total, value) =>
    `Point ${position} of ${total}: ${value}`,
};

/** The strings above with the root's `messages` overrides applied. */
export function useScatterFamilyMessages(
  overrides?: Partial<ScatterFamilyMessages>,
): ScatterFamilyMessages {
  const fromChart = useChartFamilyMessages(scatterFamilyMessages);
  // A root reads its strings before its own provider exists, so it passes its `messages` prop here.
  return useMemo(
    () => (overrides ? { ...fromChart, ...overrides } : fromChart),
    [fromChart, overrides],
  );
}
