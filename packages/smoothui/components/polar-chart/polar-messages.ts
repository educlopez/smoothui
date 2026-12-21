"use client";

import type { ChartMessages } from "@repo/smoothui/components/chart";
import {
  useChartFamilyMessages,
  useChartMessages,
} from "@repo/smoothui/components/chart";
import * as React from "react";

/** Strings the part-to-whole and polar charts add to the `chart` group. Pass your own through the root's `messages` prop to translate them. */
export interface PolarChartMessages {
  /** How to explore a radar chart from the keyboard. */
  radarKeyboardHint: string;
  /** How to explore a pie, donut or ring chart from the keyboard. */
  sliceKeyboardHint: string;
  /** Accessible name of the sunburst breadcrumb trail. */
  sunburstBreadcrumb: string;
  /** Hint under a sunburst while it shows the whole tree. */
  sunburstHint: string;
  /** Hint under a sunburst while it is zoomed into a node. */
  sunburstHintZoomed: string;
  /** How to explore a sunburst chart from the keyboard. */
  sunburstKeyboardHint: string;
  /** Accessible name of the centre button that zooms a sunburst out one level. */
  sunburstZoomOut: (parent: string) => string;
  /** Label of the centre of a donut or ring chart while nothing is active. */
  total: string;
}

export const polarChartMessages: PolarChartMessages = {
  radarKeyboardHint:
    "Use the left and right arrow keys to move between metrics, and the up and down arrow keys to move between series.",
  sliceKeyboardHint:
    "Use the arrow keys to move between slices, Home and End to jump to the first and last.",
  sunburstBreadcrumb: "Hierarchy",
  sunburstHint: "Select a segment to zoom in.",
  sunburstHintZoomed: "Select the centre or press Escape to zoom out.",
  sunburstKeyboardHint:
    "Use the arrow keys to move between segments, Enter to zoom into one, and Escape to zoom out.",
  sunburstZoomOut: (parent) => `Zoom out to ${parent}`,
  total: "Total",
};

/** The chart strings plus the polar ones, with any the root received through `messages` on top. */
export function usePolarMessages(): ChartMessages & PolarChartMessages {
  const base = useChartMessages();
  const polar = useChartFamilyMessages(polarChartMessages);
  return React.useMemo(() => ({ ...base, ...polar }), [base, polar]);
}
