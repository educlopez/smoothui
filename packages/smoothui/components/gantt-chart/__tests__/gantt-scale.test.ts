import { describe, expect, it } from "vitest";
import { ganttMessages } from "../gantt-messages";
import {
  GANTT_SCALE_NAMES,
  GANTT_ZOOM_LIMITS,
  ganttDateAt,
  ganttDayOffset,
  ganttElbowPath,
  ganttLinkEnds,
  ganttLinkPath,
  ganttRevealPeriod,
  ganttScaleViewport,
  ganttSegmentProgress,
  ganttTierOpacity,
  ganttTierTicks,
  ganttWeekendRuns,
  ganttZoomRange,
  normalizeGanttRows,
  parseGanttDate,
} from "../gantt-scale";

// Wednesday 4 March 2026, local time.
const TODAY = new Date(2026, 2, 4);
const NUMBER_PATH = /^M[\d.-]+,[\d.-]+/;

describe("parseGanttDate", () => {
  it("returns null for empty input", () => {
    expect(parseGanttDate(null)).toBeNull();
    expect(parseGanttDate(undefined)).toBeNull();
    expect(parseGanttDate("")).toBeNull();
  });

  it("keeps valid dates and drops invalid ones", () => {
    const date = new Date(2026, 0, 1);
    expect(parseGanttDate(date)).toBe(date);
    expect(parseGanttDate(new Date("nope"))).toBeNull();
  });

  it("reads timestamps", () => {
    expect(parseGanttDate(0)?.getTime()).toBe(0);
    expect(parseGanttDate(Number.NaN)).toBeNull();
    expect(parseGanttDate(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("reads ISO days as local dates", () => {
    const parsed = parseGanttDate(" 2026-12-01 ");
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(11);
    expect(parsed?.getDate()).toBe(1);
    expect(parsed?.getHours()).toBe(0);
  });

  it("falls back to Date parsing and rejects garbage", () => {
    expect(parseGanttDate("2026-03-04T12:00:00Z")).toBeInstanceOf(Date);
    expect(parseGanttDate("not a date")).toBeNull();
  });
});

describe("day offsets", () => {
  it("counts whole calendar days from today", () => {
    expect(ganttDayOffset(TODAY, TODAY)).toBe(0);
    expect(ganttDayOffset(new Date(2026, 2, 5, 23), TODAY)).toBe(1);
    expect(ganttDayOffset(new Date(2026, 1, 25), TODAY)).toBe(-7);
  });

  it("maps an offset back to a local date and drops fractions", () => {
    expect(ganttDateAt(0, TODAY).getDate()).toBe(4);
    expect(ganttDateAt(28, TODAY)).toEqual(new Date(2026, 3, 1));
    expect(ganttDateAt(1.9, TODAY).getDate()).toBe(5);
    expect(ganttDateAt(-0.5, TODAY).getDate()).toBe(3);
  });
});

describe("normalizeGanttRows", () => {
  it("normalises single bars, segments, dependencies and parents", () => {
    const rows = normalizeGanttRows(
      [
        {
          dependencies: ["b", { id: "c", type: "SS" }, { id: "d" }, 4, null],
          end: "2026-03-09",
          id: "a",
          name: "Alpha",
          progress: 2,
          start: "2026-03-02",
        },
        {
          id: "b",
          parentId: "a",
          segments: [
            { end: null, kind: "qa", start: "2026-03-20" },
            {
              end: "2026-03-10",
              kind: "build",
              progress: -1,
              start: "2026-03-05",
            },
            { start: "bad" },
          ],
        },
        { id: 3, name: "Child", parentId: 3 },
        { name: "Grandchild", parentId: "b" },
      ],
      TODAY,
    );
    expect(rows).toHaveLength(4);
    const [a, b, c, d] = rows;
    expect(a.id).toBe("a");
    expect(a.name).toBe("Alpha");
    expect(a.progress).toBe(1);
    expect(a.startDay).toBe(-2);
    expect(a.endDay).toBe(5);
    expect(a.dependencies).toEqual([
      { id: "b", type: "FS" },
      { id: "c", type: "SS" },
      { id: "d", type: "FS" },
    ]);
    expect(a.level).toBe(1);

    expect(b.name).toBe("b");
    expect(b.segments.map((s) => s.kind)).toEqual(["build", "qa"]);
    expect(b.segments.map((s) => s.index)).toEqual([0, 1]);
    expect(b.segments[0].progress).toBe(0);
    expect(b.segments[1].end).toBeNull();
    expect(b.segments[1].endDay).toBe(Number.POSITIVE_INFINITY);
    expect(b.endDay).toBe(Number.POSITIVE_INFINITY);
    expect(b.level).toBe(2);
    expect(b.parentId).toBe("a");

    // Self-parent does not loop; no dates gives no segments.
    expect(c.id).toBe("3");
    expect(c.parentId).toBe("3");
    expect(c.level).toBe(1);
    expect(c.segments).toEqual([]);
    expect(c.startDay).toBe(0);
    expect(c.endDay).toBe(0);

    expect(d.id).toBe("3");
    expect(d.level).toBe(3);
  });

  it("covers at least one day for same-day, missing or reversed ends", () => {
    const rows = normalizeGanttRows(
      [
        { end: "2026-03-04", id: "same", start: "2026-03-04" },
        { id: "open", start: "2026-03-04" },
        { end: "2026-03-01", id: "reversed", start: "2026-03-04" },
      ],
      TODAY,
    );
    for (const row of rows) {
      expect(row.segments[0].endDay - row.segments[0].startDay).toBe(1);
    }
  });

  it("honours custom field keys and tolerates bad input", () => {
    const rows = normalizeGanttRows(
      [
        {
          after: ["x"],
          done: 0.25,
          from: "2026-03-04",
          key: "k",
          label: "Custom",
          owner: "root",
          to: "2026-03-06",
        },
      ],
      TODAY,
      {
        dependenciesKey: "after",
        endKey: "to",
        idKey: "key",
        nameKey: "label",
        parentKey: "owner",
        progressKey: "done",
        startKey: "from",
      },
    );
    expect(rows[0]).toMatchObject({
      endDay: 2,
      id: "k",
      name: "Custom",
      parentId: "root",
      progress: 0.25,
      startDay: 0,
    });
    expect(rows[0].dependencies).toEqual([{ id: "x", type: "FS" }]);
    expect(normalizeGanttRows("nope" as unknown as object[], TODAY)).toEqual(
      [],
    );
  });
});

describe("ganttSegmentProgress", () => {
  const [row] = normalizeGanttRows(
    [
      {
        id: "r",
        progress: 0.75,
        segments: [
          { end: "2026-03-08", start: "2026-03-04" },
          { end: "2026-03-12", start: "2026-03-08" },
        ],
      },
    ],
    TODAY,
  );

  it("spreads row progress over the row's span", () => {
    expect(ganttSegmentProgress(row, row.segments[0])).toBe(1);
    expect(ganttSegmentProgress(row, row.segments[1])).toBe(0.5);
  });

  it("prefers the segment's own progress", () => {
    const segment = { ...row.segments[0], progress: 0.1 };
    expect(ganttSegmentProgress(row, segment)).toBe(0.1);
  });

  it("is undefined without progress or segments", () => {
    const bare = { ...row, progress: undefined };
    expect(ganttSegmentProgress(bare, row.segments[0])).toBeUndefined();
    const empty = { ...row, segments: [] };
    expect(ganttSegmentProgress(empty, row.segments[0])).toBeUndefined();
  });

  it("handles open-ended segments", () => {
    const [open] = normalizeGanttRows(
      [{ end: null, id: "o", progress: 0.4, start: "2026-03-04" }],
      TODAY,
    );
    expect(ganttSegmentProgress(open, open.segments[0])).toBe(0.4);

    const [mixed] = normalizeGanttRows(
      [
        {
          id: "m",
          progress: 0.5,
          segments: [
            { end: "2026-03-08", start: "2026-03-04" },
            { end: null, start: "2026-03-08" },
          ],
        },
      ],
      TODAY,
    );
    // Boundary at day 2, open segment starts at day 4.
    expect(ganttSegmentProgress(mixed, mixed.segments[1])).toBe(0);
    const [overlap] = normalizeGanttRows(
      [
        {
          id: "v",
          progress: 0.75,
          segments: [
            { end: "2026-03-12", start: "2026-03-04" },
            { end: null, start: "2026-03-08" },
          ],
        },
      ],
      TODAY,
    );
    // Boundary at day 6 is past the open segment's start (day 4).
    expect(ganttSegmentProgress(overlap, overlap.segments[1])).toBe(0.75);
  });
});

describe("viewport and reveal", () => {
  it("starts at today for every scale", () => {
    for (const scale of GANTT_SCALE_NAMES) {
      expect(ganttScaleViewport(scale, false, TODAY).start).toBe(0);
    }
    expect(ganttScaleViewport("day", false, TODAY).end).toBe(7);
    expect(ganttScaleViewport("quarter", false, TODAY).end).toBe(91);
  });

  it("adds the previous period on the left when revealed", () => {
    expect(ganttScaleViewport("day", true, TODAY)).toEqual({
      end: 7,
      start: -7,
    });
    expect(ganttScaleViewport("week", true, TODAY)).toEqual({
      end: 14,
      start: -7,
    });
    // Back to 1 February.
    expect(ganttScaleViewport("month", true, TODAY)).toEqual({
      end: 28,
      start: -31,
    });
    // Back to 1 October 2025.
    expect(ganttScaleViewport("quarter", true, TODAY).start).toBe(
      ganttDayOffset(new Date(2025, 9, 1), TODAY),
    );
  });

  it("names the period the reveal adds", () => {
    expect(ganttRevealPeriod("week", TODAY)).toEqual({
      date: new Date(2026, 1, 25),
      unit: "week",
    });
    expect(ganttRevealPeriod("day", TODAY).unit).toBe("week");
    expect(ganttRevealPeriod("month", TODAY)).toEqual({
      date: new Date(2026, 1, 1),
      unit: "month",
    });
    expect(ganttRevealPeriod("quarter", TODAY)).toEqual({
      date: new Date(2025, 9, 1),
      unit: "quarter",
    });
  });
});

describe("ganttZoomRange", () => {
  it("keeps the pivot in place", () => {
    const next = ganttZoomRange({ end: 20, start: 0 }, 2, 10);
    expect(next).toEqual({ end: 30, start: -10 });
  });

  it("clamps the span to the zoom limits", () => {
    const tight = ganttZoomRange({ end: 10, start: 0 }, 0.1, 0);
    expect(tight.end - tight.start).toBe(GANTT_ZOOM_LIMITS.min);
    const wide = ganttZoomRange({ end: 100, start: 0 }, 10, 100);
    expect(wide.end - wide.start).toBe(GANTT_ZOOM_LIMITS.max);
    expect(wide.end).toBe(100);
  });

  it("centres on the pivot for an empty range", () => {
    const next = ganttZoomRange({ end: 5, start: 5 }, 2, 5);
    expect(next).toEqual({ end: 8.5, start: 1.5 });
  });
});

describe("ticks", () => {
  it("fades tiers in by available pixels", () => {
    expect(ganttTierOpacity("day", 10)).toBe(0);
    expect(ganttTierOpacity("day", 40)).toBe(1);
    expect(ganttTierOpacity("day", 27.5)).toBeCloseTo(0.5);
    expect(ganttTierOpacity("month", 1)).toBe(0);
    expect(ganttTierOpacity("quarter", 1)).toBe(1);
  });

  it("lists day, week, month and quarter ticks", () => {
    expect(ganttTierTicks("day", 0, 3, TODAY)).toHaveLength(4);
    const weeks = ganttTierTicks("week", 0, 14, TODAY);
    expect(weeks.map((t) => t.date.getDay())).toEqual([1, 1]);
    const sundays = ganttTierTicks("week", 0, 14, TODAY, 0);
    expect(sundays.every((t) => t.date.getDay() === 0)).toBe(true);
    const months = ganttTierTicks("month", 0, 60, TODAY);
    expect(months.map((t) => t.date.getMonth())).toEqual([3, 4]);
    expect(months[0].tier).toBe("month");
    const quarters = ganttTierTicks("quarter", -100, 200, TODAY);
    expect(quarters.map((t) => t.date.getMonth())).toEqual([0, 3, 6]);
  });

  it("gives up on absurd ranges", () => {
    expect(ganttTierTicks("day", 0, 6000, TODAY)).toEqual([]);
  });

  it("groups weekends into runs", () => {
    // Saturday 7 and Sunday 8 March, then 14 and 15.
    expect(ganttWeekendRuns(0, 14, TODAY)).toEqual([
      { end: 5, start: 3 },
      { end: 12, start: 10 },
    ]);
    expect(ganttWeekendRuns(0, 7, TODAY, [3])).toEqual([{ end: 1, start: 0 }]);
    expect(ganttWeekendRuns(0, 7, TODAY, [])).toEqual([]);
  });
});

describe("paths", () => {
  it("returns nothing for fewer than two points", () => {
    expect(ganttElbowPath([])).toBe("");
    expect(ganttElbowPath([{ x: 0, y: 0 }])).toBe("");
  });

  it("draws straight lines between two points", () => {
    expect(
      ganttElbowPath([
        { x: 0, y: 0 },
        { x: 10.123, y: 0 },
      ]),
    ).toBe("M0,0 L10.12,0");
  });

  const elbow = [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 20, y: 20 },
  ];

  it("rounds, bevels or squares corners", () => {
    expect(ganttElbowPath(elbow, "round", 6)).toBe(
      "M0,0 L14,0 Q20,0 20,6 L20,20",
    );
    expect(ganttElbowPath(elbow, "bevel", 6)).toBe("M0,0 L14,0 L20,6 L20,20");
    expect(ganttElbowPath(elbow, "miter")).toBe("M0,0 L20,0 L20,20");
    expect(ganttElbowPath(elbow, "round", 0)).toBe("M0,0 L20,0 L20,20");
  });

  it("places link ends by type", () => {
    const source = { x0: 0, x1: 10, y: 5 };
    const target = { x0: 20, x1: 30, y: 15 };
    expect(ganttLinkEnds("FS", source, target)).toEqual({
      from: { x: 10, y: 5 },
      in: 1,
      out: 1,
      to: { x: 20, y: 15 },
    });
    expect(ganttLinkEnds("SS", source, target)).toMatchObject({
      from: { x: 0 },
      in: 1,
      out: -1,
      to: { x: 20 },
    });
    expect(ganttLinkEnds("FF", source, target)).toMatchObject({
      from: { x: 10 },
      in: -1,
      out: 1,
      to: { x: 30 },
    });
    expect(ganttLinkEnds("SF", source, target)).toMatchObject({
      from: { x: 0 },
      in: -1,
      out: -1,
      to: { x: 30 },
    });
  });

  it("draws a bump curve", () => {
    const link = ganttLinkEnds(
      "FS",
      { x0: 0, x1: 10, y: 0 },
      { x0: 100, x1: 110, y: 40 },
    );
    expect(ganttLinkPath(link, { curve: "bump" })).toBe(
      "M10,0 C55,0 55,40 100,40",
    );
  });

  it("turns once when there is room, else detours along the row boundary", () => {
    const roomy = ganttLinkEnds(
      "FS",
      { x0: 0, x1: 10, y: 0 },
      { x0: 100, x1: 110, y: 40 },
    );
    const simple = ganttLinkPath(roomy, { corner: "miter" });
    expect(simple).toBe("M10,0 L20,0 L20,40 L100,40");

    const tight = ganttLinkEnds(
      "FS",
      { x0: 0, x1: 100, y: 0 },
      { x0: 50, x1: 150, y: 40 },
    );
    const detour = ganttLinkPath(tight, { corner: "miter", rowHeight: 40 });
    expect(detour).toBe("M100,0 L110,0 L110,20 L40,20 L40,40 L50,40");

    const upward = ganttLinkEnds(
      "FS",
      { x0: 0, x1: 100, y: 40 },
      { x0: 50, x1: 150, y: 40 },
    );
    expect(ganttLinkPath(upward, { corner: "miter" })).toContain("L110,60");

    const startToStart = ganttLinkEnds(
      "SS",
      { x0: 50, x1: 100, y: 0 },
      { x0: 80, x1: 150, y: 40 },
    );
    expect(ganttLinkPath(startToStart)).toMatch(NUMBER_PATH);
    const finishToFinish = ganttLinkEnds(
      "FF",
      { x0: 0, x1: 100, y: 0 },
      { x0: 20, x1: 60, y: 40 },
    );
    expect(ganttLinkPath(finishToFinish, { corner: "miter" })).toBe(
      "M100,0 L110,0 L110,40 L60,40",
    );
  });
});

describe("ganttMessages", () => {
  it("formats every default string", () => {
    expect(ganttMessages.ganttBlocks("A")).toBe("Blocks A.");
    expect(ganttMessages.ganttDependsOn("B")).toBe("Depends on B.");
    expect(ganttMessages.ganttProgress("40%")).toBe("40% done");
    expect(ganttMessages.ganttQuarter(1, 2027)).toBe("Q1 2027");
    expect(ganttMessages.ganttRange("a", "b")).toBe("a to b");
    expect(ganttMessages.ganttRemoveDependency("A", "B")).toBe(
      "Remove dependency from A to B",
    );
    expect(
      ganttMessages.ganttTask({
        kind: "Build",
        name: "Task",
        progress: "10% done",
        range: "a to b",
        selected: true,
      }),
    ).toBe("Task, selected, Build, a to b, 10% done");
    expect(ganttMessages.ganttTask({ name: "Task", range: "r" })).toBe(
      "Task, r",
    );
    expect(ganttMessages.ganttTodayAction("return", "x")).toBe(
      "go back to today",
    );
    expect(ganttMessages.ganttTodayAction("show", "May")).toBe("show May");
    expect(ganttMessages.ganttTodayAction("hide", "May")).toBe("hide May");
  });
});
