import { describe, expect, it } from "vitest";
import {
  buildHeatmapCalendar,
  buildHeatmapRowOpacity,
  evenHeatmapThresholds,
  getHeatmapLevel,
  HEATMAP_SEPARATOR_MARK,
  heatmapCalendarRow,
  rowOpacityAt,
} from "../heatmap-calendar";

/** 1 March 2026 is a Sunday. */
const day = (offset: number) => new Date(2026, 2, 1 + offset);

describe("getHeatmapLevel", () => {
  const thresholds = [3, 6, 9];

  it("returns 0 for missing, non-finite, zero and negative values", () => {
    expect(getHeatmapLevel(null, thresholds)).toBe(0);
    expect(getHeatmapLevel(undefined, thresholds)).toBe(0);
    expect(getHeatmapLevel(Number.NaN, thresholds)).toBe(0);
    expect(getHeatmapLevel(Number.POSITIVE_INFINITY, thresholds)).toBe(0);
    expect(getHeatmapLevel(0, thresholds)).toBe(0);
    expect(getHeatmapLevel(-4, thresholds)).toBe(0);
  });

  it("adds one level per threshold reached", () => {
    expect(getHeatmapLevel(2, thresholds)).toBe(1);
    expect(getHeatmapLevel(3, thresholds)).toBe(2);
    expect(getHeatmapLevel(5.9, thresholds)).toBe(2);
    expect(getHeatmapLevel(6, thresholds)).toBe(3);
    expect(getHeatmapLevel(9, thresholds)).toBe(4);
    expect(getHeatmapLevel(100, thresholds)).toBe(4);
  });

  it("is level 1 for any positive value without thresholds", () => {
    expect(getHeatmapLevel(0.1, [])).toBe(1);
    expect(getHeatmapLevel(1e9, [])).toBe(1);
  });
});

describe("evenHeatmapThresholds", () => {
  it("splits (0, max] into equal steps", () => {
    expect(evenHeatmapThresholds(8, 4)).toEqual([2, 4, 6]);
    expect(evenHeatmapThresholds(10, 2)).toEqual([5]);
  });

  it("returns no thresholds for one level and rounds the level count", () => {
    expect(evenHeatmapThresholds(10, 1)).toEqual([]);
    expect(evenHeatmapThresholds(10, 0)).toEqual([]);
    expect(evenHeatmapThresholds(9, 2.6)).toEqual([3, 6]);
  });

  it("falls back to 1, 2, 3... without a positive maximum", () => {
    expect(evenHeatmapThresholds(0, 4)).toEqual([1, 2, 3]);
    expect(evenHeatmapThresholds(-5, 3)).toEqual([1, 2]);
    expect(evenHeatmapThresholds(Number.NaN, 2)).toEqual([1]);
  });
});

describe("heatmapCalendarRow", () => {
  it("is the weekday when weeks start on Sunday", () => {
    expect(heatmapCalendarRow(day(0))).toBe(0);
    expect(heatmapCalendarRow(day(6))).toBe(6);
  });

  it("rotates rows by the week start day", () => {
    expect(heatmapCalendarRow(day(0), 1)).toBe(6);
    expect(heatmapCalendarRow(day(1), 1)).toBe(0);
    expect(heatmapCalendarRow(day(6), 6)).toBe(0);
  });
});

describe("buildHeatmapCalendar", () => {
  it("returns no columns without days", () => {
    expect(buildHeatmapCalendar([])).toEqual([]);
  });

  it("groups days into weeks and sorts them", () => {
    const days = [5, 0, 7, 13, 3].map((offset) => ({
      date: day(offset),
      value: offset,
    }));
    const columns = buildHeatmapCalendar(days);
    expect(columns.map((c) => c.bin)).toEqual([0, 1]);
    expect(columns[0].bins.map((b) => b.count)).toEqual([0, 3, 5]);
    expect(columns[1].bins.map((b) => b.count)).toEqual([7, 13]);
    expect(columns[0].bins[1]).toEqual({ bin: 3, count: 3, date: day(3) });
  });

  it("keeps empty weeks between distant days", () => {
    const columns = buildHeatmapCalendar([
      { date: day(0), value: 1 },
      { date: day(21), value: null },
    ]);
    expect(columns).toHaveLength(4);
    expect(columns[1].bins).toEqual([]);
    expect(columns[3].bins[0].count).toBeNull();
  });

  it("starts weeks on the given day", () => {
    const columns = buildHeatmapCalendar(
      [
        { date: day(0), value: 1 },
        { date: day(1), value: 2 },
      ],
      { weekStartDay: 1 },
    );
    expect(columns).toHaveLength(2);
    expect(columns[0].bins[0].bin).toBe(0);
    expect(columns[1].bins[0].bin).toBe(1);
  });

  it("ignores the time of day and survives a daylight saving change", () => {
    const columns = buildHeatmapCalendar([
      { date: new Date(2026, 2, 22, 23, 30), value: 1 },
      { date: new Date(2026, 2, 29, 0, 15), value: 2 },
      { date: new Date(2026, 3, 4, 12), value: 3 },
    ]);
    expect(columns).toHaveLength(2);
    expect(columns[1].bins.map((b) => b.count)).toEqual([2, 3]);
  });
});

describe("buildHeatmapRowOpacity", () => {
  it("dims listed rows", () => {
    expect(buildHeatmapRowOpacity([0, 6], 0.4)).toEqual([
      0.4, 1, 1, 1, 1, 1, 0.4,
    ]);
  });

  it("dims rows matched by a predicate, for any row count", () => {
    expect(buildHeatmapRowOpacity((row) => row % 2 === 1, 0.5, 4)).toEqual([
      1, 0.5, 1, 0.5,
    ]);
  });
});

describe("rowOpacityAt", () => {
  it("reads undefined, a number or a list", () => {
    expect(rowOpacityAt(undefined, 2)).toBe(1);
    expect(rowOpacityAt(0.3, 5)).toBe(0.3);
    expect(rowOpacityAt([0.2, 0.4], 1)).toBe(0.4);
    expect(rowOpacityAt([0.2], 4)).toBe(1);
  });
});

describe("HEATMAP_SEPARATOR_MARK", () => {
  it("is a stable marker key", () => {
    expect(HEATMAP_SEPARATOR_MARK).toBe("heatmapSeparator");
  });
});
