"use client";

import * as React from "react";
import { useChartMessages } from "./chart-a11y";

/**
 * The strings of one chart family: its English defaults, with every key the root received under `messages` on top.
 * A key only replaces a default of the same type, so a string never takes the place of a function.
 */
export function useChartFamilyMessages<T extends object>(defaults: T): T {
  const chart = useChartMessages() as unknown as Record<string, unknown>;
  return React.useMemo(() => {
    const out = { ...defaults } as Record<string, unknown>;
    for (const key of Object.keys(defaults)) {
      const value = chart[key];
      if (value !== undefined && typeof value === typeof out[key]) {
        out[key] = value;
      }
    }
    return out as T;
  }, [chart, defaults]);
}
