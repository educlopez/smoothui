import { toFiniteNumber } from "@repo/smoothui/components/bar-chart";
import type { ChartColor } from "@repo/smoothui/components/chart";

/** What a waterfall bar is. */
export type WaterfallKind = "increase" | "decrease" | "total";

/** The fields `waterfallData` adds to each row. */
export interface WaterfallFields {
  /** Role of the bar's kind, for `Bar colorKey`. */
  waterfallColor: ChartColor;
  /** Running total after this row: where the bar ends. */
  waterfallEnd: number;
  waterfallKind: WaterfallKind;
  /** Running total before this row: where the bar starts. */
  waterfallStart: number;
}

export interface WaterfallOptions {
  /** Role of each kind. Defaults to `positive`, `negative` and `chart-1`. */
  colors?: Partial<Record<WaterfallKind, ChartColor>>;
  /** Key that marks a row as a total when truthy. Defaults to `total`. */
  totalKey?: string;
  /** Key holding each row's change. Defaults to `value`. */
  valueKey?: string;
}

/**
 * Rows of a waterfall with the start, end, kind and role of each bar. A total always starts at zero: with a value it
 * sets the running total (an opening balance), without one it shows the running total so far (a subtotal or the
 * closing balance). A row with a missing or non-numeric value adds nothing.
 */
export function waterfallData<T extends Record<string, unknown>>(
  rows: readonly T[],
  options: WaterfallOptions = {},
): (T & WaterfallFields)[] {
  const { valueKey = "value", totalKey = "total", colors = {} } = options;
  const roles: Record<WaterfallKind, ChartColor> = {
    decrease: colors.decrease ?? "negative",
    increase: colors.increase ?? "positive",
    total: colors.total ?? "chart-1",
  };
  let running = 0;
  return rows.map((row) => {
    const value = toFiniteNumber(row[valueKey]);
    if (row[totalKey]) {
      if (value !== null) {
        running = value;
      }
      return {
        ...row,
        waterfallColor: roles.total,
        waterfallEnd: running,
        waterfallKind: "total",
        waterfallStart: 0,
      };
    }
    const change = value ?? 0;
    const start = running;
    running += change;
    const kind: WaterfallKind = change < 0 ? "decrease" : "increase";
    return {
      ...row,
      waterfallColor: roles[kind],
      waterfallEnd: running,
      waterfallKind: kind,
      waterfallStart: start,
    };
  });
}
