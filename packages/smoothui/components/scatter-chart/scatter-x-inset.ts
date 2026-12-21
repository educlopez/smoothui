import type { ChartDatum, ChartXValue } from "@repo/smoothui/components/chart";

function numericX(value: unknown): number | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.getTime();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

/** The smallest gap between adjacent distinct x values of time or number rows, in data units; null otherwise. */
export function smallestXStep(
  data: ChartDatum[],
  xDataKey: string,
): number | null {
  const values = [
    ...new Set(
      data
        .map((row) => numericX(row[xDataKey]))
        .filter((v): v is number => v !== null),
    ),
  ].sort((a, b) => a - b);
  if (values.length < 2) {
    return null;
  }
  let step = Number.POSITIVE_INFINITY;
  for (let i = 1; i < values.length; i += 1) {
    step = Math.min(step, values[i] - values[i - 1]);
  }
  return Number.isFinite(step) && step > 0 ? step : null;
}

/**
 * An x domain that pads time or number rows by `fraction` of the smallest step on each side, so a bar centred on its
 * row, or a jittered point, stays inside the plot. Undefined for label axes or fewer than two distinct values.
 */
export function insetXDomain(
  data: ChartDatum[],
  xDataKey: string,
  fraction: number,
): [ChartXValue, ChartXValue] | undefined {
  const step = smallestXStep(data, xDataKey);
  if (step === null || fraction <= 0) {
    return;
  }
  const numbers = data
    .map((row) => numericX(row[xDataKey]))
    .filter((v): v is number => v !== null);
  const lo = Math.min(...numbers) - step * fraction;
  const hi = Math.max(...numbers) + step * fraction;
  const isDate = data.some((row) => row[xDataKey] instanceof Date);
  return isDate ? [new Date(lo), new Date(hi)] : [lo, hi];
}

/** True when the x values of the rows are dates or numbers. */
export function hasContinuousX(data: ChartDatum[], xDataKey: string): boolean {
  const first = data.find(
    (row) => row[xDataKey] !== null && row[xDataKey] !== undefined,
  )?.[xDataKey];
  return first instanceof Date || typeof first === "number";
}
