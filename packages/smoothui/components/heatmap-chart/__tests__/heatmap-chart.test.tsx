import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen, waitFor } from "../../../test-utils/render";
import HeatmapChart, {
  buildHeatmapCalendar,
  type HeatmapCellGeometry,
  HeatmapCells,
  type HeatmapChartProps,
  type HeatmapColumn,
  HeatmapLegend,
  HeatmapSeparator,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
  nextHeatmapCell,
  useHeatmap,
  useOptionalHeatmap,
} from "../index";

const noop = () => undefined;
const LESS_THAN = /\(< /;
const BETWEEN = /\(.+–.+\)/;
const AT_LEAST = /\(≥ /;

/** Two weeks from Sunday 1 March 2026, value = day offset. */
const CALENDAR = buildHeatmapCalendar(
  Array.from({ length: 14 }, (_, i) => ({
    date: new Date(2026, 2, 1 + i),
    value: i,
  })),
);

const GRID: HeatmapColumn[] = [
  {
    bin: 0,
    bins: [
      { bin: 0, count: 1 },
      { bin: 1, count: null },
    ],
    label: "Mon",
  },
  {
    bin: 1,
    bins: [
      { bin: 0, count: 8, label: "Tuesday morning" },
      { bin: 1, count: 4 },
    ],
    label: "Tue",
  },
  { bin: 2, bins: [{ bin: 1, count: 0 }], label: "Wed" },
];

function mockReducedMotion(reduce: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    addEventListener: noop,
    addListener: noop,
    dispatchEvent: () => false,
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    removeEventListener: noop,
    removeListener: noop,
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
  vi.useRealTimers();
});

const formatX = (v: unknown) =>
  v instanceof Date ? `D${v.getDate()}` : String(v);

function Calendar({
  children,
  ...props
}: Partial<HeatmapChartProps> & { children?: React.ReactNode }) {
  return (
    <HeatmapChart
      aria-label="Activity"
      bins={[3, 6, 9]}
      data={CALENDAR}
      formatX={formatX}
      {...props}
    >
      {children ?? (
        <>
          <HeatmapXAxis />
          <HeatmapYAxis />
          <HeatmapCells />
          <HeatmapTooltip />
          <HeatmapLegend />
        </>
      )}
    </HeatmapChart>
  );
}

const cells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-mark="cell"]'));
const cellAt = (container: HTMLElement, column: number, row: number) =>
  container.querySelector(
    `[data-mark="cell"][data-column="${column}"][data-row="${row}"]`,
  ) as Element;
const live = (container: HTMLElement) =>
  container.querySelector('[data-slot="chart-live-region"]')?.textContent ?? "";
const tooltip = (container: HTMLElement) =>
  container.querySelector('[data-slot="heatmap-tooltip"]');
const group = () => screen.getByRole("group");
const press = (key: string) => fireEvent.keyDown(group(), { key });

describe("nextHeatmapCell", () => {
  const make = (column: number, row: number): HeatmapCellGeometry => ({
    column,
    key: `${column}:${row}`,
    label: `${column}/${row}`,
    level: 0,
    row,
    value: 0,
    x: 0,
    y: 0,
  });
  const list = [make(0, 0), make(0, 2), make(2, 0), make(1, 1)];
  const index = new Map(list.map((c) => [c.key, c]));
  const next = (key: string, current: HeatmapCellGeometry | null) =>
    nextHeatmapCell(key, current, list, index, 3, 3);

  it("ignores other keys and empty grids", () => {
    expect(next("Enter", list[0])).toBeUndefined();
    expect(nextHeatmapCell("ArrowRight", null, [], new Map(), 0, 0)).toBe(
      undefined,
    );
  });

  it("starts at the first or last cell and clears on Escape", () => {
    expect(next("ArrowDown", null)).toBe(list[0]);
    expect(next("End", null)).toBe(list[2]);
    expect(next("Escape", list[0])).toBeNull();
  });

  it("skips gaps and stays at the edge", () => {
    expect(next("ArrowRight", list[0])).toBe(list[2]);
    expect(next("ArrowLeft", list[2])).toBe(list[0]);
    expect(next("ArrowDown", list[0])).toBe(list[1]);
    expect(next("ArrowUp", list[1])).toBe(list[0]);
    expect(next("ArrowUp", list[0])).toBe(list[0]);
    expect(next("ArrowRight", list[3])).toBe(list[3]);
  });

  it("jumps to the ends of the row", () => {
    expect(next("Home", list[2])).toBe(list[0]);
    expect(next("End", list[0])).toBe(list[2]);
  });
});

describe("HeatmapChart", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<Calendar />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("draws one cell per day on its weekday row", () => {
    const { container } = render(<Calendar />);
    expect(cells(container)).toHaveLength(14);
    expect(cellAt(container, 1, 6)).toHaveAttribute("data-value", "13");
    expect(cellAt(container, 0, 0)).toHaveAttribute("data-level", "0");
    expect(cellAt(container, 0, 2)).toHaveAttribute("data-level", "1");
    expect(cellAt(container, 0, 3)).toHaveAttribute("data-level", "2");
    expect(cellAt(container, 1, 2)).toHaveAttribute("data-level", "4");
    expect(
      container.querySelector('[data-chart="heatmap-chart"]'),
    ).toBeTruthy();
  });

  it("labels months and odd weekdays", () => {
    const { container } = render(<Calendar />);
    const x = container.querySelector('[data-slot="heatmap-x-axis"]');
    expect(x?.querySelectorAll("text")).toHaveLength(1);
    expect(x).toHaveTextContent("Mar");
    const y = container.querySelector('[data-slot="heatmap-y-axis"]');
    expect(y?.querySelectorAll("text")).toHaveLength(3);
    expect(y).toHaveTextContent("Mon");
  });

  it("walks cells with the keyboard and announces each", () => {
    const { container } = render(<Calendar />);
    expect(group()).toHaveAttribute("tabindex", "0");
    press("ArrowRight");
    expect(live(container)).toBe("D1: 0, no activity");
    press("ArrowDown");
    expect(live(container)).toBe("D2: 1, level 1 of 4");
    press("ArrowRight");
    expect(live(container)).toBe("D9: 8, level 3 of 4");
    expect(
      container.querySelector('[data-slot="heatmap-active-cell"]'),
    ).toBeTruthy();
    press("Home");
    expect(live(container)).toContain("D2");
    press("End");
    expect(live(container)).toContain("D9");
    press("ArrowUp");
    expect(live(container)).toContain("D8");
    press("ArrowLeft");
    expect(live(container)).toContain("D1");
    press("q");
    expect(live(container)).toContain("D1");
    press("Escape");
    expect(live(container)).toBe("");
  });

  it("clears on blur and on pointer leave", () => {
    const onHoverChange = vi.fn();
    const { container } = render(<Calendar onHoverChange={onHoverChange} />);
    press("Home");
    fireEvent.blur(group());
    expect(live(container)).toBe("");
    fireEvent.pointerEnter(cellAt(container, 0, 4).parentElement as Element);
    expect(onHoverChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ column: 0, row: 4, value: 4 }),
    );
    const root = container.querySelector('[data-slot="heatmap-cells"]')
      ?.parentElement as Element;
    fireEvent.pointerLeave(root);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("shows the tooltip on hover and hides it after the grace period", async () => {
    restore = mockReducedMotion(true);
    const { container } = render(<Calendar />);
    fireEvent.pointerEnter(cellAt(container, 1, 3).parentElement as Element);
    expect(tooltip(container)).toHaveTextContent("D11");
    expect(tooltip(container)).toHaveTextContent("10");
    expect(tooltip(container)).toHaveTextContent("level 4 of 4");
    const root = container.querySelector('[data-slot="heatmap-cells"]')
      ?.parentElement as Element;
    fireEvent.pointerLeave(root);
    expect(tooltip(container)).toBeTruthy();
    await waitFor(() => expect(tooltip(container)).toBeNull());
  });

  it("delays the first tooltip and formats its label", () => {
    vi.useFakeTimers();
    const { container } = render(
      <Calendar>
        <HeatmapCells />
        <HeatmapTooltip
          formatLabel={(count, date) => `${count} on ${date?.getDate()}`}
          hideDelay={0}
          instant
          showDelay={200}
        />
      </Calendar>,
    );
    fireEvent.pointerEnter(cellAt(container, 0, 5).parentElement as Element);
    expect(tooltip(container)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(tooltip(container)).toHaveTextContent("5 on 6");
  });

  it("places the tooltip below a cell near the top", () => {
    restore = mockReducedMotion(true);
    const { container } = render(
      <Calendar hoveredCell={{ column: 0, row: 0 }}>
        <HeatmapCells />
        <HeatmapTooltip damping={0} />
      </Calendar>,
    );
    expect(tooltip(container)).not.toHaveClass("-translate-y-full");
  });

  it("follows a controlled hoveredCell", () => {
    const onHoverChange = vi.fn();
    const { container, rerender } = render(
      <Calendar
        hoveredCell={{ column: 1, row: 1 }}
        onHoverChange={onHoverChange}
      />,
    );
    expect(live(container)).toContain("D9");
    press("ArrowDown");
    expect(onHoverChange).toHaveBeenCalled();
    expect(live(container)).toContain("D9");
    rerender(<Calendar hoveredCell={null} />);
    expect(live(container)).toBe("");
    rerender(<Calendar hoveredCell={{ column: 9, row: 9 }} />);
    expect(live(container)).toBe("");
  });

  it("dims and scales the other cells while one is active", () => {
    const { container } = render(
      <Calendar animate={false} hoveredCell={{ column: 0, row: 1 }}>
        <HeatmapCells
          activeScale={1.2}
          inactiveOpacity={0.5}
          inactiveScale={0.9}
          rowOpacity={[1, 1, 0.5]}
        />
      </Calendar>,
    );
    expect(cellAt(container, 0, 1).parentElement).toHaveAttribute(
      "transform",
      expect.stringContaining("scale(1.2)"),
    );
    const other = cellAt(container, 1, 2).parentElement as Element;
    expect(other).toHaveAttribute(
      "transform",
      expect.stringContaining("scale(0.9)"),
    );
    expect(other).toHaveAttribute("opacity", "0.25");
  });

  it("ignores pointer on cells that opt out of interaction", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <Calendar onHoverChange={onHoverChange}>
        <HeatmapCells interactive={false} />
      </Calendar>,
    );
    fireEvent.pointerEnter(cellAt(container, 0, 1).parentElement as Element);
    expect(onHoverChange).not.toHaveBeenCalled();
  });

  it("lists every level in the legend with its value range", () => {
    const { container } = render(<Calendar animate={false} />);
    const legend = screen.getByRole("list", { name: "Colour scale" });
    const levels = legend.querySelectorAll('[data-mark="legend-level"]');
    expect(levels).toHaveLength(5);
    expect(levels[0]).toHaveAttribute("aria-label", "no activity");
    expect(levels[1].getAttribute("aria-label")).toMatch(LESS_THAN);
    expect(levels[2].getAttribute("aria-label")).toMatch(BETWEEN);
    expect(levels[4].getAttribute("aria-label")).toMatch(AT_LEAST);
    expect(screen.getByText("Less")).toBeInTheDocument();
    expect(screen.getByText("More")).toBeInTheDocument();
    fireEvent.pointerEnter(levels[4]);
    const dimmed = cells(container).filter(
      (c) => c.parentElement?.getAttribute("opacity") === "0.3",
    );
    expect(dimmed.length).toBe(14 - 5);
    expect(levels[0]).toHaveStyle({ opacity: "0.3" });
    fireEvent.pointerLeave(levels[4]);
    expect(
      cells(container).every(
        (c) => c.parentElement?.getAttribute("opacity") === "1",
      ),
    ).toBe(true);
  });

  it("draws a gradient legend and custom labels", () => {
    render(
      <Calendar>
        <HeatmapCells />
        <HeatmapLegend
          align="start"
          lessLabel="Low"
          moreLabel="High"
          variant="gradient"
        />
      </Calendar>,
    );
    expect(
      screen.getByRole("img", { name: "Colour scale: Low – High" }),
    ).toBeInTheDocument();
  });

  it("renders a standalone legend from level styles", async () => {
    const { container } = render(
      <HeatmapLegend
        activeScale={1.1}
        align="center"
        interactive={false}
        levels={2}
        levelStyles={[
          {},
          { color: "chart-3" },
          { fillMode: "pattern", pattern: "dots", patternColor: "chart-2" },
        ]}
      />,
    );
    const levels = container.querySelectorAll('[data-mark="legend-level"]');
    expect(levels).toHaveLength(3);
    expect(levels[1].querySelector("rect")).toHaveAttribute(
      "fill",
      "var(--color-chart-3)",
    );
    expect(levels[2].querySelectorAll("rect")).toHaveLength(2);
    expect(levels[2]).toHaveAttribute("aria-label", "level 2 of 2");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("paints levels from levelStyles, including patterns and fills", () => {
    const { container } = render(
      <Calendar
        levelStyles={[
          { color: "muted" },
          { fill: "url(#dither)" },
          { fillMode: "pattern" },
        ]}
      />,
    );
    expect(cellAt(container, 0, 0)).toHaveAttribute(
      "fill",
      "var(--color-muted)",
    );
    expect(cellAt(container, 0, 1)).toHaveAttribute("fill", "url(#dither)");
    const patterned = cellAt(container, 0, 3).parentElement as Element;
    expect(patterned.querySelectorAll("rect")).toHaveLength(2);
    const legendLevel = container.querySelector(
      '[data-mark="legend-level"][data-level="2"]',
    ) as Element;
    expect(legendLevel.querySelectorAll("rect")).toHaveLength(2);
  });

  it("separates columns every N or by quarter", () => {
    const { container, rerender } = render(
      <Calendar>
        <HeatmapCells />
        <HeatmapSeparator every={1} spacing={4} strokeStyle="dashed" />
      </Calendar>,
    );
    const lines = () => container.querySelectorAll('[data-mark="separator"]');
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toHaveAttribute("stroke-dasharray", "4 4");
    const quarters = buildHeatmapCalendar(
      Array.from({ length: 35 }, (_, i) => ({
        date: new Date(2026, 2, 15 + i),
        value: 1,
      })),
    );
    rerender(
      <Calendar data={quarters}>
        <HeatmapCells />
        <HeatmapSeparator
          gradient={{ viaOpacity: 0.8 }}
          groupBy="quarter"
          showLabels
          startOffset={4}
          stroke="chart-2"
        />
      </Calendar>,
    );
    expect(lines()).toHaveLength(1);
    expect(lines()[0].getAttribute("stroke")).toMatch(/^url\(#/);
    expect(screen.getByText("Q1")).toBeInTheDocument();
    expect(screen.getByText("Q2")).toBeInTheDocument();
  });

  it("groups by the columnSeparators prop without a child", () => {
    const { container } = render(
      <Calendar columnSeparators={{ every: 1, spacing: 10 }}>
        <HeatmapCells />
      </Calendar>,
    );
    const x0 = Number(cellAt(container, 0, 0).getAttribute("x"));
    const x1 = Number(cellAt(container, 1, 0).getAttribute("x"));
    const size = Number(cellAt(container, 0, 0).getAttribute("width"));
    expect(x1 - x0).toBe(size + 2 + 10);
  });

  it("keeps only the columns inside xDomain", () => {
    const { container } = render(
      <Calendar xDomain={[new Date(2026, 2, 9), new Date(2026, 2, 20)]} />,
    );
    expect(cells(container)).toHaveLength(7);
  });

  it("rotates weekday rows by weekStartDay", () => {
    const { container } = render(<Calendar weekStartDay={1} />);
    const sunday = container.querySelector(
      '[data-mark="cell"][data-value="0"]',
    );
    expect(sunday).toHaveAttribute("data-row", "6");
    expect(
      container.querySelector('[data-slot="heatmap-y-axis"] text'),
    ).toHaveTextContent("Tue");
  });

  it("formats weekday initials and filters rows", () => {
    const { container, rerender } = render(
      <Calendar>
        <HeatmapYAxis labelFormat="initial" rowOpacity={0.5} tickFilter="all" />
      </Calendar>,
    );
    const texts = () =>
      Array.from(
        container.querySelectorAll('[data-slot="heatmap-y-axis"] text'),
      );
    expect(texts()).toHaveLength(7);
    expect(texts()[0]).toHaveTextContent("S");
    expect(texts()[0]).toHaveAttribute("opacity", "0.5");
    rerender(
      <Calendar>
        <HeatmapYAxis tickFilter="even" />
      </Calendar>,
    );
    expect(texts()).toHaveLength(4);
  });

  it("draws a grid with row and column labels", () => {
    const { container } = render(
      <HeatmapChart data={GRID} rowLabels={["AM", "PM"]}>
        <HeatmapXAxis every={2} />
        <HeatmapYAxis />
        <HeatmapCells />
      </HeatmapChart>,
    );
    expect(cells(container)).toHaveLength(5);
    const x = container.querySelector('[data-slot="heatmap-x-axis"]');
    expect(x?.textContent).toBe("MonWed");
    expect(
      container.querySelector('[data-slot="heatmap-y-axis"]')?.textContent,
    ).toBe("AMPM");
    press("ArrowRight");
    expect(live(container)).toBe("AM, Mon: 1, level 1 of 4");
    press("ArrowRight");
    expect(live(container)).toContain("Tuesday morning: 8");
    press("ArrowDown");
    expect(live(container)).toBe("PM, Tue: 4, level 3 of 4");
    press("ArrowLeft");
    expect(live(container)).toBe("PM, Mon: No data, no activity");
  });

  it("numbers unnamed grid rows and columns", () => {
    const { container } = render(
      <HeatmapChart
        data={[{ bin: 0, bins: [{ bin: 2, count: 3 }] }]}
        levels={2}
      >
        <HeatmapXAxis />
        <HeatmapCells />
      </HeatmapChart>,
    );
    expect(
      container.querySelector('[data-slot="heatmap-x-axis"]')?.textContent,
    ).toBe("1");
    press("Home");
    expect(live(container)).toBe("3, 1: 3, level 2 of 2");
  });

  it("places dateless calendar cells by their bin", () => {
    const { container } = render(
      <HeatmapChart
        data={[{ bin: 0, bins: [{ bin: 3, count: 2 }] }]}
        mode="calendar"
        weekStartDay={1}
      >
        <HeatmapCells />
        <HeatmapXAxis />
        <HeatmapSeparator groupBy="quarter" showLabels />
      </HeatmapChart>,
    );
    expect(cells(container)[0]).toHaveAttribute("data-row", "2");
  });

  it("fits cells into a fixed height with the fill layout", () => {
    const { container } = render(
      <Calendar height={140} layout="fill" sizingColumnCount={4} />,
    );
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg).toHaveAttribute("height", "140");
  });

  it("uses an aspect ratio for the fill layout, and a fixed bin size", () => {
    const { container } = render(<Calendar layout="fill" />);
    expect(cells(container)).toHaveLength(14);
    const fixed = render(<Calendar binSize={9} gap={1} />);
    expect(cells(fixed.container)[0]).toHaveAttribute("width", "9");
  });

  it("reveals cells over time, and at once under reduced motion", async () => {
    const { container } = render(<Calendar animationDuration={30} />);
    expect(cells(container)[13].parentElement).toHaveAttribute("opacity", "0");
    await waitFor(() =>
      expect(cells(container)[13].parentElement).toHaveAttribute(
        "opacity",
        "1",
      ),
    );
    restore = mockReducedMotion(true);
    const reduced = render(<Calendar enterStaggerScale={2} />);
    expect(cells(reduced.container)[13].parentElement).toHaveAttribute(
      "opacity",
      "1",
    );
  });

  it("renders a static image when not interactive", () => {
    const { container } = render(<Calendar interactive={false} />);
    expect(screen.getByRole("img", { name: "Activity" })).not.toHaveAttribute(
      "tabindex",
    );
    fireEvent.pointerEnter(screen.getByText("Less"));
    expect(
      container.querySelector('[data-slot="chart-live-region"]'),
    ).toBeNull();
  });

  it("takes no focus stop without cells", () => {
    render(<HeatmapChart data={[]} />);
    expect(group()).not.toHaveAttribute("tabindex");
  });

  it("renders the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Calendar status="loading" />);
    expect(screen.getByText("Loading chart")).toBeInTheDocument();
    rerender(<Calendar status="empty" />);
    expect(screen.getByText("No data to show")).toBeInTheDocument();
    rerender(<Calendar onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("derives even thresholds and replaces strings", () => {
    const { container } = render(
      <HeatmapChart
        data={CALENDAR}
        formatValue={(v) => `${v} commits`}
        formatX={formatX}
        messages={{
          heatmapCell: (label, value, level) => `${label}|${value}|${level}`,
          heatmapLevel: (level) => `L${level}`,
        }}
      >
        <HeatmapCells />
      </HeatmapChart>,
    );
    press("End");
    expect(live(container)).toBe("D14|13 commits|L4");
  });

  it("throws when a part is used outside the chart", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(noop);
    expect(() => renderHook(() => useHeatmap())).toThrow(
      "useHeatmap must be used inside HeatmapChart.",
    );
    expect(renderHook(() => useOptionalHeatmap()).result.current).toBeNull();
    spy.mockRestore();
  });
});
