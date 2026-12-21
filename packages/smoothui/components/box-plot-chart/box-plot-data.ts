import { quantileSorted } from "d3-array";

/** The fields `boxPlotData` adds to each row. */
export interface BoxPlotFields {
  boxCount: number;
  /** Upper whisker end. */
  boxMax: number;
  boxMean: number;
  boxMedian: number;
  /** Lower whisker end. */
  boxMin: number;
  /** Samples beyond the whiskers. */
  boxOutliers: number[];
  /** First quartile: the bottom of the box. */
  boxQ1: number;
  /** Third quartile: the top of the box. */
  boxQ3: number;
}

/** How far the whiskers reach: IQRs past the box, or the smallest and largest sample. */
export type BoxPlotWhisker = number | "minmax";

export interface BoxPlotOptions {
  /** Key holding each row's samples. Defaults to `values`. */
  valuesKey?: string;
  /** Whisker reach in IQRs past the box; `minmax` runs them to the extremes, with no outliers. Defaults to 1.5. */
  whisker?: BoxPlotWhisker;
}

/**
 * The five numbers, mean, count and outliers of one set of samples. Quartiles interpolate linearly (the d3 and R
 * default). Values that are not finite numbers are skipped; with no samples every number is NaN, so nothing draws.
 */
export function boxPlotStats(
  samples: readonly unknown[],
  whisker: BoxPlotWhisker = 1.5,
): BoxPlotFields {
  // Blank cells are skipped before the conversion: `Number(null)` and `Number("")` are 0, not missing.
  const sorted = samples
    .filter((v) => v !== null && v !== undefined && v !== "")
    .map((v) => (typeof v === "number" ? v : Number(v)))
    .filter((v) => Number.isFinite(v))
    .sort((a, b) => a - b);
  if (!sorted.length) {
    return {
      boxCount: 0,
      boxMax: Number.NaN,
      boxMean: Number.NaN,
      boxMedian: Number.NaN,
      boxMin: Number.NaN,
      boxOutliers: [],
      boxQ1: Number.NaN,
      boxQ3: Number.NaN,
    };
  }
  const q1 = quantileSorted(sorted, 0.25) as number;
  const median = quantileSorted(sorted, 0.5) as number;
  const q3 = quantileSorted(sorted, 0.75) as number;
  const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length;
  if (whisker === "minmax") {
    return {
      boxCount: sorted.length,
      boxMax: sorted.at(-1) ?? median,
      boxMean: mean,
      boxMedian: median,
      boxMin: sorted[0],
      boxOutliers: [],
      boxQ1: q1,
      boxQ3: q3,
    };
  }
  const reach = Math.max(0, whisker) * (q3 - q1);
  const lowFence = q1 - reach;
  const highFence = q3 + reach;
  const inside = sorted.filter((v) => v >= lowFence && v <= highFence);
  return {
    boxCount: sorted.length,
    boxMax: inside.at(-1) ?? q3,
    boxMean: mean,
    boxMedian: median,
    boxMin: inside.length ? inside[0] : q1,
    boxOutliers: sorted.filter((v) => v < lowFence || v > highFence),
    boxQ1: q1,
    boxQ3: q3,
  };
}

/** Rows with the box plot fields of their samples added; your own fields are kept. */
export function boxPlotData<T extends Record<string, unknown>>(
  rows: readonly T[],
  options: BoxPlotOptions = {},
): (T & BoxPlotFields)[] {
  const { valuesKey = "values", whisker = 1.5 } = options;
  return rows.map((row) => {
    const raw = row[valuesKey];
    return { ...row, ...boxPlotStats(Array.isArray(raw) ? raw : [], whisker) };
  });
}
