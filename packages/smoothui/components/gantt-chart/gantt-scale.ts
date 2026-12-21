/**
 * Pure helpers of the Gantt chart: dates as day numbers, row normalisation, the visible range of each scale, tick
 * tiers and their density, dependency paths, progress and weekend runs. No React here, so custom parts and tests can
 * use them directly.
 *
 * Every date is turned into a whole day counted from the chart's `today` (0 is today, -1 yesterday). Counting goes
 * through UTC calendar days, so daylight saving never makes a day 23 or 25 hours long.
 */

export type GanttDateInput = Date | string | number;

/** The zoom presets. Each one is a number of days in view. */
export type GanttScaleName = "day" | "week" | "month" | "quarter";

/** Days in view for each scale. `week` and `month` match the usual two-week and four-week plans. */
export const GANTT_SCALES: Record<GanttScaleName, { days: number }> = {
  day: { days: 7 },
  month: { days: 28 },
  quarter: { days: 91 },
  week: { days: 14 },
};

export const GANTT_SCALE_NAMES = Object.keys(GANTT_SCALES) as GanttScaleName[];

/** Tick tiers, from the coarsest. */
export type GanttTier = "quarter" | "month" | "week" | "day";

export const GANTT_TIERS: GanttTier[] = ["quarter", "month", "week", "day"];

const MS_PER_DAY = 86_400_000;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Reads a date: a `Date`, a timestamp, or a string (`"2026-12-01"` is a local date, not UTC midnight). */
export function parseGanttDate(
  value: GanttDateInput | null | undefined,
): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? new Date(value) : null;
  }
  const iso = ISO_DAY.exec(value.trim());
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function calendarDay(date: Date): number {
  return Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY,
  );
}

/** Whole days from `today` to `date` (both read as local calendar days). */
export function ganttDayOffset(date: Date, today: Date): number {
  return calendarDay(date) - calendarDay(today);
}

/** The local date `offset` days after `today` (fractions are dropped). */
export function ganttDateAt(offset: number, today: Date): Date {
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + Math.floor(offset),
  );
}

/** A dependency link as the data names it. */
export type GanttLinkType = "FS" | "SS" | "FF" | "SF";

export interface GanttDependencyInput {
  id: string;
  type?: GanttLinkType;
}

/** A phase of a row in the data. */
export interface GanttSegmentInput {
  end?: GanttDateInput | null;
  kind?: string;
  progress?: number;
  start: GanttDateInput;
}

/** A phase of a row, read and placed in day space. */
export interface GanttSegment {
  /** Exclusive end; null while open-ended. */
  end: Date | null;
  /** Day after the last one covered; `Infinity` when open-ended. */
  endDay: number;
  /** Position in its row, from 0. */
  index: number;
  kind?: string;
  progress?: number;
  start: Date;
  /** First day covered, counted from today. */
  startDay: number;
}

/** A row of the chart, normalised from the data. */
export interface GanttRow<T = Record<string, unknown>> {
  /** The original object. */
  datum: T;
  dependencies: { id: string; type: GanttLinkType }[];
  /** Day after the last one covered (`Infinity` when a segment is open). */
  endDay: number;
  id: string;
  /** Position in the data, from 0. */
  index: number;
  /** Nesting depth, from 1. */
  level: number;
  name: string;
  parentId?: string;
  progress?: number;
  segments: GanttSegment[];
  /** First day covered by any segment. */
  startDay: number;
}

export interface GanttFieldKeys {
  dependenciesKey?: string;
  endKey?: string;
  idKey?: string;
  nameKey?: string;
  parentKey?: string;
  progressKey?: string;
  segmentsKey?: string;
  startKey?: string;
}

function clampProgress(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return;
  }
  return Math.min(1, Math.max(0, value));
}

function readSegment(
  input: GanttSegmentInput,
  index: number,
  today: Date,
): GanttSegment | null {
  const start = parseGanttDate(input.start);
  if (!start) {
    return null;
  }
  const end = input.end === null ? null : parseGanttDate(input.end ?? null);
  const startDay = ganttDayOffset(start, today);
  let endDay = input.end === null ? Number.POSITIVE_INFINITY : startDay + 1;
  if (end) {
    endDay = ganttDayOffset(end, today);
  }
  // A same-day segment still covers its day; an end before the start is read as one day.
  if (endDay <= startDay) {
    endDay = startDay + 1;
  }
  return {
    end,
    endDay,
    index,
    kind: input.kind,
    progress: clampProgress(input.progress),
    start,
    startDay,
  };
}

/** A dependency entry as written (an id, or `{ id, type }`), or null when it is neither. */
function readDependency(
  d: unknown,
): { id: string; type: GanttLinkType } | null {
  if (typeof d === "string") {
    return { id: d, type: "FS" };
  }
  if (
    d &&
    typeof d === "object" &&
    typeof (d as GanttDependencyInput).id === "string"
  ) {
    return {
      id: (d as GanttDependencyInput).id,
      type: (d as GanttDependencyInput).type ?? "FS",
    };
  }
  return null;
}

/** Turns the data into rows with segments in day space. Rows with no readable date keep an empty segment list. */
export function normalizeGanttRows<T extends object>(
  data: T[],
  today: Date,
  keys: GanttFieldKeys = {},
): GanttRow<T>[] {
  const {
    idKey = "id",
    nameKey = "name",
    startKey = "start",
    endKey = "end",
    segmentsKey = "segments",
    progressKey = "progress",
    dependenciesKey = "dependencies",
    parentKey = "parentId",
  } = keys;
  const rows = (Array.isArray(data) ? data : []).map((datum, index) => {
    const record = datum as Record<string, unknown>;
    const rawSegments = record[segmentsKey];
    let inputs: GanttSegmentInput[] = [];
    if (Array.isArray(rawSegments)) {
      inputs = rawSegments as GanttSegmentInput[];
    } else if (record[startKey] !== undefined) {
      inputs = [
        {
          end: record[endKey] as GanttDateInput | null | undefined,
          start: record[startKey] as GanttDateInput,
        },
      ];
    }
    const segments = inputs
      .map((input, i) => readSegment(input, i, today))
      .filter((s): s is GanttSegment => s !== null)
      .sort((a, b) => a.startDay - b.startDay)
      .map((s, i) => ({ ...s, index: i }));
    const rawDeps = record[dependenciesKey];
    const dependencies = Array.isArray(rawDeps)
      ? rawDeps
          .map((d) => readDependency(d))
          .filter((d): d is { id: string; type: GanttLinkType } => d !== null)
      : [];
    const parent = record[parentKey];
    return {
      datum,
      dependencies,
      endDay: segments.length ? Math.max(...segments.map((s) => s.endDay)) : 0,
      id: String(record[idKey] ?? index),
      index,
      level: 1,
      name: String(record[nameKey] ?? record[idKey] ?? index),
      parentId:
        typeof parent === "string" || typeof parent === "number"
          ? String(parent)
          : undefined,
      progress: clampProgress(record[progressKey]),
      segments,
      startDay: segments.length
        ? Math.min(...segments.map((s) => s.startDay))
        : 0,
    } satisfies GanttRow<T>;
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const row of rows) {
    let level = 1;
    let parent = row.parentId ? byId.get(row.parentId) : undefined;
    const seen = new Set<string>([row.id]);
    while (parent && !seen.has(parent.id)) {
      seen.add(parent.id);
      level += 1;
      parent = parent.parentId ? byId.get(parent.parentId) : undefined;
    }
    row.level = level;
  }
  return rows;
}

/**
 * Share of a segment that is done, 0–1, or undefined when nothing says. A segment's own `progress` wins; a row's
 * `progress` is spread over the row's whole span, so with two equal phases and 0.75 the first is done and the second
 * half done.
 */
export function ganttSegmentProgress(
  row: GanttRow<unknown>,
  segment: GanttSegment,
): number | undefined {
  if (segment.progress !== undefined) {
    return segment.progress;
  }
  if (row.progress === undefined || !row.segments.length) {
    return;
  }
  const finite = row.segments.filter((s) => Number.isFinite(s.endDay));
  if (!finite.length) {
    return row.progress;
  }
  const start = row.startDay;
  const end = Math.max(...finite.map((s) => s.endDay));
  const boundary = start + row.progress * (end - start);
  if (!Number.isFinite(segment.endDay)) {
    return boundary > segment.startDay ? row.progress : 0;
  }
  const span = segment.endDay - segment.startDay;
  return Math.min(1, Math.max(0, (boundary - segment.startDay) / span));
}

/**
 * The visible range of a scale, in days from today: today at the left edge, and with `revealed` the previous period
 * added on the left while the right edge stays put (the previous week on `day` and `week`, back to the first of last
 * month on `month`, back to the start of the previous quarter on `quarter`).
 */
export function ganttScaleViewport(
  scale: GanttScaleName,
  revealed: boolean,
  today: Date,
): { start: number; end: number } {
  const span = GANTT_SCALES[scale].days;
  const end = span;
  if (!revealed) {
    return { end, start: 0 };
  }
  if (scale === "month") {
    const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return { end, start: ganttDayOffset(first, today) };
  }
  if (scale === "quarter") {
    const quarterStart = Math.floor(today.getMonth() / 3) * 3;
    const first = new Date(today.getFullYear(), quarterStart - 3, 1);
    return { end, start: ganttDayOffset(first, today) };
  }
  return { end, start: -7 };
}

/** What the Today reveal adds, for its accessible name: the previous week, or the previous month or quarter. */
export function ganttRevealPeriod(
  scale: GanttScaleName,
  today: Date,
): { unit: "week" | "month" | "quarter"; date: Date } {
  if (scale === "month") {
    return {
      date: new Date(today.getFullYear(), today.getMonth() - 1, 1),
      unit: "month",
    };
  }
  if (scale === "quarter") {
    const quarterStart = Math.floor(today.getMonth() / 3) * 3;
    return {
      date: new Date(today.getFullYear(), quarterStart - 3, 1),
      unit: "quarter",
    };
  }
  return { date: ganttDateAt(-7, today), unit: "week" };
}

/** Days a pinch or Ctrl + wheel zoom may show: about a week to about six months. */
export const GANTT_ZOOM_LIMITS = { max: 182, min: 7 } as const;

/**
 * Zooms a range around a pivot day by `factor` (above 1 shows more days), keeping the pivot at the same place on
 * screen, and clamps the span to the zoom limits.
 */
export function ganttZoomRange(
  range: { start: number; end: number },
  factor: number,
  pivot: number,
) {
  const span = range.end - range.start;
  const next = Math.min(
    GANTT_ZOOM_LIMITS.max,
    Math.max(GANTT_ZOOM_LIMITS.min, span * factor),
  );
  const ratio = span > 0 ? (pivot - range.start) / span : 0.5;
  const start = pivot - ratio * next;
  return { end: start + next, start };
}

const TIER_DAYS: Record<GanttTier, number> = {
  day: 1,
  month: 30.4,
  quarter: 91.3,
  week: 7,
};
const TIER_MIN_PX: Record<GanttTier, number> = {
  day: 22,
  month: 48,
  quarter: 48,
  week: 44,
};

/**
 * Opacity of a tick tier at a given day width: 0 when its unit is too narrow for a label, 1 once it has room, a
 * short fade in between. Day, week and month labels come and go with the zoom instead of swapping.
 */
export function ganttTierOpacity(tier: GanttTier, dayWidth: number): number {
  const px = dayWidth * TIER_DAYS[tier];
  const min = TIER_MIN_PX[tier];
  return Math.min(1, Math.max(0, (px - min) / (min * 0.5)));
}

export interface GanttTick {
  date: Date;
  /** Day from today. */
  day: number;
  tier: GanttTier;
}

/**
 * Ticks of a tier between two days (both included, widened to whole days): every day, the first day of each week
 * (`weekStartsOn`, 0 = Sunday), the first of each month, or the first of each quarter.
 */
export function ganttTierTicks(
  tier: GanttTier,
  from: number,
  to: number,
  today: Date,
  weekStartsOn = 1,
): GanttTick[] {
  const ticks: GanttTick[] = [];
  const first = Math.floor(from);
  const last = Math.ceil(to);
  if (last - first > 5000) {
    return ticks;
  }
  for (let day = first; day <= last; day += 1) {
    const date = ganttDateAt(day, today);
    const keep =
      tier === "day" ||
      (tier === "week" && date.getDay() === weekStartsOn) ||
      (tier === "month" && date.getDate() === 1) ||
      (tier === "quarter" && date.getDate() === 1 && date.getMonth() % 3 === 0);
    if (keep) {
      ticks.push({ date, day, tier });
    }
  }
  return ticks;
}

/** Consecutive weekend days between two days, as `[start, end)` runs. */
export function ganttWeekendRuns(
  from: number,
  to: number,
  today: Date,
  weekendDays: number[] = [6, 0],
) {
  const runs: { start: number; end: number }[] = [];
  const set = new Set(weekendDays);
  let open: { start: number; end: number } | null = null;
  for (let day = Math.floor(from); day < Math.ceil(to); day += 1) {
    if (set.has(ganttDateAt(day, today).getDay())) {
      if (open && open.end === day) {
        open.end = day + 1;
      } else {
        open = { end: day + 1, start: day };
        runs.push(open);
      }
    }
  }
  return runs;
}

export type GanttCorner = "round" | "bevel" | "miter";

interface Point {
  x: number;
  y: number;
}

/** A path through points with the elbows rounded, cut at 45 degrees, or square. */
export function ganttElbowPath(
  points: Point[],
  corner: GanttCorner = "round",
  radius = 6,
): string {
  if (points.length < 2) {
    return "";
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  let d = `M${f(points[0].x)},${f(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const p = points[i];
    const next = points[i + 1];
    const inLength = Math.hypot(p.x - prev.x, p.y - prev.y);
    const outLength = Math.hypot(next.x - p.x, next.y - p.y);
    const r =
      corner === "miter" ? 0 : Math.min(radius, inLength / 2, outLength / 2);
    if (r <= 0) {
      d += ` L${f(p.x)},${f(p.y)}`;
      continue;
    }
    const a = {
      x: p.x - ((p.x - prev.x) / inLength) * r,
      y: p.y - ((p.y - prev.y) / inLength) * r,
    };
    const b = {
      x: p.x + ((next.x - p.x) / outLength) * r,
      y: p.y + ((next.y - p.y) / outLength) * r,
    };
    d += ` L${f(a.x)},${f(a.y)}`;
    d +=
      corner === "round"
        ? ` Q${f(p.x)},${f(p.y)} ${f(b.x)},${f(b.y)}`
        : ` L${f(b.x)},${f(b.y)}`;
  }
  const last = points.at(-1);
  return last ? `${d} L${f(last.x)},${f(last.y)}` : d;
}

export interface GanttLinkGeometry {
  /** Where the link leaves the predecessor. */
  from: Point;
  /** +1 enters moving right (into a start), -1 enters moving left (into an end). */
  in: 1 | -1;
  /** +1 leaves rightwards (from an end), -1 leaves leftwards (from a start). */
  out: 1 | -1;
  /** Where it enters the successor. */
  to: Point;
}

/** Where a link of a type leaves and enters two bars, given each bar's left and right edges and centre line. */
export function ganttLinkEnds(
  type: GanttLinkType,
  source: { x0: number; x1: number; y: number },
  target: { x0: number; x1: number; y: number },
): GanttLinkGeometry {
  const fromEnd = type === "FS" || type === "FF";
  const intoStart = type === "FS" || type === "SS";
  return {
    from: { x: fromEnd ? source.x1 : source.x0, y: source.y },
    in: intoStart ? 1 : -1,
    out: fromEnd ? 1 : -1,
    to: { x: intoStart ? target.x0 : target.x1, y: target.y },
  };
}

/**
 * The SVG path of a dependency link: `step` runs out of the bar by `stub`, turns once when it can and otherwise
 * detours along the row boundary; `bump` is one smooth S-curve.
 */
export function ganttLinkPath(
  link: GanttLinkGeometry,
  options: {
    curve?: "step" | "bump";
    corner?: GanttCorner;
    cornerRadius?: number;
    stub?: number;
    rowHeight?: number;
  } = {},
): string {
  const {
    curve = "step",
    corner = "round",
    cornerRadius = 6,
    stub = 10,
    rowHeight = 40,
  } = options;
  const { from, to } = link;
  if (curve === "bump") {
    const k = Math.max(stub * 3, Math.abs(to.x - from.x) / 2);
    const f = (n: number) => Math.round(n * 100) / 100;
    return `M${f(from.x)},${f(from.y)} C${f(from.x + link.out * k)},${f(from.y)} ${f(to.x - link.in * k)},${f(to.y)} ${f(to.x)},${f(to.y)}`;
  }
  const lo = Math.max(
    link.out > 0 ? from.x + stub : Number.NEGATIVE_INFINITY,
    link.in < 0 ? to.x + stub : Number.NEGATIVE_INFINITY,
  );
  const hi = Math.min(
    link.out < 0 ? from.x - stub : Number.POSITIVE_INFINITY,
    link.in > 0 ? to.x - stub : Number.POSITIVE_INFINITY,
  );
  if (lo <= hi) {
    const mx = link.out > 0 ? lo : hi;
    return ganttElbowPath(
      [from, { x: mx, y: from.y }, { x: mx, y: to.y }, to],
      corner,
      cornerRadius,
    );
  }
  const ax = from.x + link.out * stub;
  const dx = to.x - link.in * stub;
  const ymid = from.y + Math.sign(to.y - from.y || 1) * (rowHeight / 2);
  return ganttElbowPath(
    [
      from,
      { x: ax, y: from.y },
      { x: ax, y: ymid },
      { x: dx, y: ymid },
      { x: dx, y: to.y },
      to,
    ],
    corner,
    cornerRadius,
  );
}
