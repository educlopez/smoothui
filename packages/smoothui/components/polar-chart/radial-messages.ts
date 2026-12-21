"use client";

import {
  useChartFamilyMessages,
  useChartMessages,
} from "@repo/smoothui/components/chart";
import * as React from "react";

/** Strings the radial chart and the gauge add to the `chart` messages group. */
export interface RadialChartMessages {
  /** Accessible name of a Gauge without an `aria-label`. */
  gauge: string;
  /** Keyboard hint of an interactive RadialChart, read once when it takes focus. */
  radialKeyboardHint: string;
  /** Label under the centre value of a RadialChart or a Gauge at rest. */
  total: string;
}

/** English defaults; the root's `messages` prop overrides them by key. */
export const radialChartMessages: RadialChartMessages = {
  gauge: "Gauge",
  radialKeyboardHint:
    "Use the arrow keys to move between segments, Home and End to jump to the first and last.",
  total: "Total",
};

/** The chart messages with the radial strings, with any the root received through `messages` on top. */
export function useRadialMessages() {
  const base = useChartMessages();
  const radial = useChartFamilyMessages(radialChartMessages);
  return React.useMemo(() => ({ ...base, ...radial }), [base, radial]);
}
