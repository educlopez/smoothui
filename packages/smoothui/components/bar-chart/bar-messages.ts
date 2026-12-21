"use client";

import { useChartFamilyMessages } from "@repo/smoothui/components/chart";
import { useMemo } from "react";

/** Strings of the bar family, with English defaults; the chart root's `messages` prop overrides any of them by key. */
export interface BarChartMessages {
  boxMax: string;
  boxMedian: string;
  boxMin: string;
  boxOutliers: string;
  boxQ1: string;
  boxQ3: string;
  waterfallChange: string;
  waterfallDecrease: string;
  waterfallIncrease: string;
  waterfallTotal: string;
}

export const barChartMessages: BarChartMessages = {
  boxMax: "Max",
  boxMedian: "Median",
  boxMin: "Min",
  boxOutliers: "Outliers",
  boxQ1: "Q1",
  boxQ3: "Q3",
  waterfallChange: "Change",
  waterfallDecrease: "Decrease",
  waterfallIncrease: "Increase",
  waterfallTotal: "Total",
};

/** The bar strings with any the root's `messages` prop defines. */
export function useBarChartMessages(
  overrides?: Partial<BarChartMessages>,
): BarChartMessages {
  const fromChart = useChartFamilyMessages(barChartMessages);
  // A root reads its strings before its own provider exists, so it passes its `messages` prop here.
  return useMemo(
    () => (overrides ? { ...fromChart, ...overrides } : fromChart),
    [fromChart, overrides],
  );
}
