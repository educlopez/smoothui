"use client";

import {
  type ChartMessagesInput,
  useChartFamilyMessages,
  useChartMessages,
} from "@repo/smoothui/components/chart";
import * as React from "react";

/** Map strings. Pass any of them to the root's `messages` prop to replace it. */
export interface ChoroplethMessages {
  /** Role description of the map surface. */
  map: string;
  /** How to explore the map with the keyboard. */
  mapKeyboardHint: string;
  /** Value of a region without data. */
  noData: string;
  /** Default label of the value row in the tooltip. */
  value: string;
}

export const choroplethMessages: ChoroplethMessages = {
  map: "Map",
  mapKeyboardHint:
    "Use the arrow keys to move between regions, Home and End to jump to the first and last, Enter to zoom to a region, plus and minus to zoom, and Escape to zoom out.",
  noData: "No data",
  value: "Value",
};

/** What the `messages` prop of `ChoroplethChart` takes: the shared chart strings and the map ones. */
export type ChoroplethMessagesInput = ChartMessagesInput &
  Partial<ChoroplethMessages>;

/** The shared chart strings plus the map strings: English defaults with the root's `messages` on top. */
export function useChoroplethMessages() {
  const chart = useChartMessages();
  const map = useChartFamilyMessages(choroplethMessages);
  return React.useMemo(() => ({ ...chart, ...map }), [chart, map]);
}
