/** One cell of a heatmap column. */
export interface HeatmapBin {
  /** Row index in the source data. In a calendar, the weekday (0 Sunday to 6 Saturday) is read from `date` instead. */
  bin: number;
  /** The value of the cell. `null` means no data (drawn as the empty level and announced as such). */
  count: number | null;
  /** The day of the cell, for calendar layouts. */
  date?: Date;
  /** Name of the cell in the tooltip and the announcement, for grid layouts. Defaults to row and column labels. */
  label?: string;
}

/** One column of a heatmap: a week in a calendar, a category in a grid. */
export interface HeatmapColumn {
  /** Column index (week number or category position). */
  bin: number;
  bins: HeatmapBin[];
  /** Column label for grid layouts. */
  label?: string;
}

/** Weekday a grid row starts on: 0 Sunday to 6 Saturday. */
export type HeatmapWeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Level of a value against ascending thresholds: 0 for no value or zero and below, 1 below the first threshold, then
 * one more level per threshold reached. With `thresholds = [3, 6, 9]`, 2 is level 1, 3 is level 2 and 10 is level 4.
 */
export function getHeatmapLevel(
  value: number | null | undefined,
  thresholds: readonly number[],
): number {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return 0;
  }
  let level = 1;
  thresholds.forEach((threshold, i) => {
    if (value >= threshold) {
      level = i + 2;
    }
  });
  return level;
}

/** Thresholds that split (0, max] into `levels` equal steps: `levels - 1` values. */
export function evenHeatmapThresholds(max: number, levels: number): number[] {
  const count = Math.max(1, Math.round(levels));
  if (!(max > 0)) {
    return Array.from({ length: count - 1 }, (_, i) => i + 1);
  }
  return Array.from({ length: count - 1 }, (_, i) => (max * (i + 1)) / count);
}

/** Display row of a date in a calendar whose first row is `weekStartDay`. */
export function heatmapCalendarRow(
  date: Date,
  weekStartDay: HeatmapWeekDay = 0,
): number {
  return (date.getDay() - weekStartDay + 7) % 7;
}

/**
 * Builds calendar columns (one per week, starting on `weekStartDay`) from daily values. Missing days inside the range
 * are left out, so a partial first or last week keeps its gaps.
 */
export function buildHeatmapCalendar(
  days: readonly { date: Date; value: number | null }[],
  options: { weekStartDay?: HeatmapWeekDay } = {},
): HeatmapColumn[] {
  const weekStartDay = options.weekStartDay ?? 0;
  const sorted = [...days].sort((a, b) => a.date.getTime() - b.date.getTime());
  if (!sorted.length) {
    return [];
  }
  const first = sorted[0].date;
  const start = new Date(
    first.getFullYear(),
    first.getMonth(),
    first.getDate() - heatmapCalendarRow(first, weekStartDay),
  );
  const columns: HeatmapColumn[] = [];
  for (const day of sorted) {
    const dayStart = new Date(
      day.date.getFullYear(),
      day.date.getMonth(),
      day.date.getDate(),
    );
    const week = Math.floor(
      Math.round((dayStart.getTime() - start.getTime()) / 86_400_000) / 7,
    );
    while (columns.length <= week) {
      columns.push({ bin: columns.length, bins: [] });
    }
    columns[week].bins.push({
      bin: day.date.getDay(),
      count: day.value,
      date: day.date,
    });
  }
  return columns;
}

/**
 * Per-row opacity for `HeatmapCells` and `HeatmapYAxis`: rows listed (or matched by the predicate) take `opacity`,
 * the others 1. Rows are display rows, after the `weekStartDay` rotation.
 */
export function buildHeatmapRowOpacity(
  rows: readonly number[] | ((row: number) => boolean),
  opacity: number,
  rowCount = 7,
): number[] {
  const match =
    typeof rows === "function" ? rows : (row: number) => rows.includes(row);
  return Array.from({ length: rowCount }, (_, row) =>
    match(row) ? opacity : 1,
  );
}

/** Opacity of a display row from a `rowOpacity` prop. */
export function rowOpacityAt(
  rowOpacity: number | readonly number[] | undefined,
  row: number,
): number {
  if (rowOpacity === undefined) {
    return 1;
  }
  if (typeof rowOpacity === "number") {
    return rowOpacity;
  }
  return rowOpacity[row] ?? 1;
}

/**
 * Marker a separator component carries, so the root reads its grouping before rendering. It lives here, in a module
 * with no imports of its own, because the root re-exports the parts and the parts read the marker: kept in the root,
 * the cycle left it uninitialised when a part was loaded first.
 */
export const HEATMAP_SEPARATOR_MARK = "heatmapSeparator";
