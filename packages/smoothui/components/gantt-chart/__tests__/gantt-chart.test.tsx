import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ganttLocaleWeekStart, useMergedRefs } from "../gantt-locale";
import {
  GanttAxis,
  GanttBars,
  GanttChart,
  type GanttChartProps,
  type GanttConfig,
  GanttDeadline,
  GanttDependencies,
  GanttGrid,
  GanttHeader,
  GanttLabel,
  GanttLabelDescription,
  GanttLabels,
  GanttLegendMarker,
  GanttScaleToggle,
  GanttSwatch,
  GanttToday,
  GanttTooltip,
  GanttWeekends,
  ganttKinds,
  ganttLegendItems,
  ganttPart,
  ganttTickLabel,
  isGanttPart,
  resolveGanttPaint,
  useGantt,
  useGanttHover,
  useOptionalGantt,
} from "../index";
import { AUTO_PLAY_LIMIT_MS, useAutoPlayLimit } from "../use-auto-play-limit";

const noop = () => undefined;
const TODAY = "2026-03-04";
const GO_BACK = /go back to today/;
const SHOW_FEBRUARY = /Today · Mar 4, show February/;
const HIDE_FEBRUARY = /hide February/;

function mockReducedMotion(reduce: boolean) {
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
}

const originalMatchMedia = window.matchMedia;

const config: GanttConfig = {
  build: { gradient: ["positive", "comparison"], gradientAngle: 45 },
  default: { color: "chart-5" },
  design: { color: "positive", label: "Design work" },
  qa: {
    pattern: "diagonal-up",
    patternColor: "negative",
    stroke: "negative",
    strokeStyle: "dashed",
  },
  review: { color: "chart-6", pattern: "dots" },
};

const data = [
  {
    end: "2026-03-09",
    id: "a",
    kind: "design",
    name: "Design",
    progress: 0.5,
    segments: [{ end: "2026-03-09", kind: "design", start: "2026-03-02" }],
  },
  {
    dependencies: ["a", "missing", "b"],
    id: "b",
    name: "Build",
    segments: [
      { end: "2026-03-16", kind: "build", progress: 0.25, start: "2026-03-09" },
      { end: null, kind: "qa", start: "2026-03-16" },
    ],
  },
  {
    dependencies: [{ id: "b", type: "SS" }],
    end: "2026-05-22",
    id: "c",
    name: "Launch",
    start: "2026-05-20",
  },
  {
    end: "2026-01-05",
    id: "d",
    name: "Archive",
    parentId: "a",
    start: "2026-01-01",
  },
];

function grid(container: HTMLElement) {
  const node = container.querySelector<HTMLElement>(
    '[role="grid"], [role="treegrid"]',
  );
  if (!node) {
    throw new Error("no grid");
  }
  return node;
}

function live(container: HTMLElement) {
  return (
    container.querySelector('[data-slot="chart-live-region"]')?.textContent ??
    ""
  );
}

function todayChip(container: HTMLElement) {
  const chip = container.querySelector<HTMLButtonElement>(
    '[data-slot="gantt-today"]',
  );
  if (!chip) {
    throw new Error("no today chip");
  }
  return chip;
}

type Props = Partial<GanttChartProps<(typeof data)[number]>>;

function FullChart({
  onConnect,
  onDisconnect,
  ...props
}: Props & {
  onConnect?: (link: unknown) => void;
  onDisconnect?: (link: unknown) => void;
}) {
  return (
    <GanttChart
      config={config}
      data={data}
      locale="en-US"
      today={TODAY}
      {...props}
    >
      <GanttHeader>
        <span>Roadmap</span>
        <GanttScaleToggle />
      </GanttHeader>
      <GanttLabels title="Task">
        {(row) => (
          <>
            <GanttLabel>{row.name}</GanttLabel>
            <GanttLabelDescription>{row.id}</GanttLabelDescription>
          </>
        )}
      </GanttLabels>
      <GanttAxis position="top" />
      <GanttToday />
      <GanttGrid fadeVertical horizontal />
      <GanttWeekends />
      <GanttDeadline date="2026-03-20" label="Freeze" />
      <GanttDependencies
        markerStart="dot"
        onConnect={onConnect}
        onDisconnect={onDisconnect}
        strokeDasharray="4 3"
      />
      <GanttBars
        endLabel
        notches={() => ["2026-03-05", "bad"]}
        segmentLabel={(segment) => segment.kind}
      />
      <GanttTooltip />
      <GanttAxis position="bottom" />
      <p>Outside part</p>
    </GanttChart>
  );
}

beforeEach(() => {
  mockReducedMotion(true);
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
});

describe("GanttChart rendering", () => {
  it("renders an accessible tree grid with every part", async () => {
    const { container } = render(<FullChart summary="Four tasks" />);
    const g = grid(container);
    expect(g).toHaveAttribute("role", "treegrid");
    expect(g).toHaveAttribute("aria-label", "Tasks");
    expect(g).toHaveAttribute("aria-rowcount", "4");
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("Four tasks")).toBeInTheDocument();
    expect(screen.getByText("Outside part")).toBeInTheDocument();
    expect(screen.getByText("Roadmap")).toBeInTheDocument();
    expect(screen.getByText("Task")).toBeInTheDocument();

    // Rows: two visible bar rows, two offscreen pills.
    expect(container.querySelectorAll('[data-mark="gantt-bar"]')).toHaveLength(
      3,
    );
    expect(
      container.querySelectorAll('[data-slot="gantt-offscreen"]'),
    ).toHaveLength(2);
    expect(
      container.querySelectorAll('[data-mark="gantt-progress"]').length,
    ).toBeGreaterThan(0);
    expect(
      container.querySelectorAll('[data-slot="gantt-notch"]'),
    ).toHaveLength(1);
    expect(container.querySelectorAll('[data-mark="gantt-link"]')).toHaveLength(
      2,
    );
    expect(
      container.querySelectorAll('[data-mark="gantt-weekend"]').length,
    ).toBeGreaterThan(0);
    expect(
      container.querySelector('[data-mark="gantt-deadline-region"]'),
    ).not.toBeNull();
    expect(screen.getByText("Freeze")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="gantt-today-line"]'),
    ).not.toBeNull();
    expect(container.querySelectorAll('[data-slot="gantt-axis"]')).toHaveLength(
      2,
    );

    // Dependencies are described.
    expect(screen.getByText("Blocks Build.")).toBeInTheDocument();
    // Build also lists itself as a dependency: the description skips it, like the links do.
    expect(
      screen.getByText("Depends on Design. Blocks Launch."),
    ).toBeInTheDocument();
    expect(screen.getByText("Depends on Build.")).toBeInTheDocument();

    // Tree levels.
    const archive = container.querySelector('[data-row="3"]');
    expect(archive).toHaveAttribute("aria-level", "2");

    // The first cell names its segment.
    const firstCell = container.querySelector('[role="gridcell"]');
    expect(firstCell?.getAttribute("aria-label")).toBe(
      "Design, Design work, Mar 2, 2026 to Mar 8, 2026, 50% done",
    );
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders a flat grid with sr-only row headers and the local day", () => {
    const { container } = render(
      <GanttChart
        aria-label="Plan"
        data={[{ end: "2026-03-09", id: "x", name: "X", start: "2026-03-02" }]}
        locale="en-US"
      >
        <GanttBars startLabel={(row) => <b>{row.name}</b>} track={false} />
      </GanttChart>,
    );
    const g = grid(container);
    expect(g).toHaveAttribute("role", "grid");
    expect(g).toHaveAttribute("aria-label", "Plan");
    expect(screen.getByRole("rowheader")).toHaveClass("sr-only");
    expect(container.querySelector('[data-slot="gantt-track"]')).toBeNull();
  });

  it("shows loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(
      <GanttChart data={data} loadingLabel="Loading plan" status="loading" />,
    );
    expect(container.querySelector('[data-slot="chart"]')).toHaveAttribute(
      "data-status",
      "loading",
    );
    expect(screen.getByText("Loading plan")).toBeInTheDocument();
    rerender(<GanttChart data={[]} status="empty" />);
    expect(screen.getByText("No data to show")).toBeInTheDocument();
    rerender(<GanttChart data={[]} onRetry={onRetry} status="error" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The chart could not load",
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(grid.bind(null, container)).toThrow();
  });

  it("uses custom messages", () => {
    const { container } = render(
      <GanttChart
        data={data}
        locale="en-US"
        messages={{ ganttTasks: "Tareas", ganttToday: "Hoy" }}
        today={TODAY}
      >
        <GanttToday showDate={false} />
      </GanttChart>,
    );
    expect(grid(container)).toHaveAttribute("aria-label", "Tareas");
    expect(todayChip(container)).toHaveTextContent("Hoy");
  });

  it("renders only the row window and a custom fill", () => {
    const fill = vi.fn(() => "url(#dither)");
    const { container } = render(
      <GanttChart
        data={data}
        defs={<pattern id="dither" />}
        rowWindow={{ end: 2, start: 1 }}
        today={TODAY}
      >
        <GanttBars fill={fill} showProgress={false} />
        <GanttGrid horizontal stroke="comparison" strokeDasharray="none" />
      </GanttChart>,
    );
    expect(screen.getAllByRole("row")).toHaveLength(1);
    expect(container.querySelector('[data-slot="gantt-defs"]')).not.toBeNull();
    const segments = container.querySelectorAll('[data-slot="gantt-segment"]');
    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveAttribute("fill", "url(#dither)");
    expect(fill).toHaveBeenCalled();
    expect(container.querySelector('[data-mark="gantt-progress"]')).toBeNull();
  });

  it("plays the row reveal when motion is allowed", () => {
    mockReducedMotion(false);
    const { container } = render(
      <GanttChart data={data} today={TODAY}>
        <GanttBars />
        <GanttDependencies />
      </GanttChart>,
    );
    const clip = container.querySelector("clipPath rect");
    expect(Number(clip?.getAttribute("width"))).toBeLessThan(600);
  });
});

describe("GanttChart keyboard", () => {
  it("moves between tasks and phases and announces them", () => {
    const onSelectedChange = vi.fn();
    const { container } = render(
      <FullChart onSelectedChange={onSelectedChange} />,
    );
    const g = grid(container);
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(live(container)).toBe(
      "Design, Design work, Mar 2, 2026 to Mar 8, 2026, 50% done",
    );
    expect(g).toHaveAttribute(
      "aria-activedescendant",
      expect.stringContaining("cell-0"),
    );
    fireEvent.keyDown(g, { key: "ArrowDown" });
    expect(live(container)).toBe(
      "Build, build, Mar 9, 2026 to Mar 15, 2026, 25% done",
    );
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(live(container)).toBe("Build, qa, Mar 16, 2026 to ongoing");
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(live(container)).toContain("qa");
    fireEvent.keyDown(g, { key: "ArrowLeft" });
    expect(live(container)).toContain("build");

    fireEvent.keyDown(g, { key: "Enter" });
    expect(onSelectedChange).toHaveBeenLastCalledWith({
      rowId: "b",
      segment: 0,
    });
    expect(live(container)).toContain("Build, selected");
    expect(
      container.querySelector('[data-slot="gantt-selected"]'),
    ).not.toBeNull();
    expect(
      container.querySelectorAll('[data-mark="gantt-link"][data-active]'),
    ).toHaveLength(2);

    fireEvent.keyDown(g, { key: "Escape" });
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
    fireEvent.keyDown(g, { key: "Escape" });
    expect(live(container)).toBe("");

    fireEvent.keyDown(g, { key: "End" });
    expect(live(container)).toContain("Archive");
    fireEvent.keyDown(g, { key: "Home" });
    expect(live(container)).toContain("Design");
    fireEvent.keyDown(g, { key: "a" });
    expect(live(container)).toContain("Design");

    fireEvent.blur(g);
    expect(live(container)).toBe("");
  });

  it("pans with Shift and Page keys and jumps to off-screen tasks", () => {
    const { container } = render(<FullChart />);
    const g = grid(container);
    const chip = todayChip(container);
    fireEvent.keyDown(g, { key: "ArrowRight", shiftKey: true });
    expect(chip).toHaveAccessibleName(GO_BACK);
    fireEvent.click(chip);
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);
    fireEvent.keyDown(g, { key: "PageDown" });
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
    fireEvent.click(todayChip(container));
    fireEvent.keyDown(g, { key: "PageUp" });
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
    fireEvent.click(todayChip(container));

    // Launch is two months out: moving onto it pans the view there.
    fireEvent.keyDown(g, { key: "ArrowDown" });
    fireEvent.keyDown(g, { key: "ArrowDown" });
    fireEvent.keyDown(g, { key: "ArrowDown" });
    expect(live(container)).toContain("Launch");
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
  });

  it("ignores keys from children and keeps rows in a scrolling body", () => {
    const bodyRef = createRef<HTMLDivElement>();
    const { container } = render(
      <FullChart bodyHeight={60} bodyRef={bodyRef} pannable={false} />,
    );
    const g = grid(container);
    expect(bodyRef.current).toHaveAttribute("data-slot", "gantt-body");
    fireEvent.keyDown(g, { key: "ArrowLeft", shiftKey: true });
    fireEvent.keyDown(g, { key: "PageDown" });
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);
    fireEvent.keyDown(g, { key: "End" });
    expect(live(container)).toContain("Archive");
    fireEvent.keyDown(g, { key: "Home" });
    expect(live(container)).toContain("Design");
    const cell = container.querySelector('[role="gridcell"]');
    if (cell) {
      fireEvent.keyDown(cell, { key: "ArrowDown" });
    }
    expect(live(container)).toContain("Design");
  });

  it("does not select when not selectable and does nothing with no rows", () => {
    const onSelectedChange = vi.fn();
    const { container, rerender } = render(
      <FullChart onSelectedChange={onSelectedChange} selectable={false} />,
    );
    const g = grid(container);
    fireEvent.keyDown(g, { key: "ArrowDown" });
    fireEvent.keyDown(g, { key: "Enter" });
    expect(onSelectedChange).not.toHaveBeenCalled();
    rerender(<GanttChart data={[]} today={TODAY} />);
    const empty = grid(container);
    expect(empty).not.toHaveAttribute("tabindex");
    fireEvent.keyDown(empty, { key: "ArrowRight" });
    fireEvent.keyDown(empty, { key: "ArrowDown" });
    expect(live(container)).toBe("");
  });
});

describe("GanttChart pointer", () => {
  it("shows the tooltip, crosshair and date pill on hover", () => {
    const { container } = render(<FullChart />);
    const g = grid(container);
    // Labels take 232px; 50px into the plot of 368px over 28 days is day 3.
    fireEvent.pointerMove(g, { clientX: 282, clientY: 10 });
    const panel = container.querySelector('[data-slot="gantt-tooltip-panel"]');
    expect(panel).toHaveTextContent("Design");
    expect(panel).toHaveTextContent("Design work");
    expect(panel).toHaveTextContent("Mar 2 to Mar 8");
    expect(panel).toHaveTextContent("50% done");
    expect(
      container.querySelector('[data-slot="gantt-crosshair"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('[data-slot="gantt-date-pill"]'),
    ).toHaveTextContent("Sat, Mar 7");
    // Dims other rows and shows the connect handle of the hovered row.
    expect(
      container.querySelector('[data-row-id="b"]')?.getAttribute("opacity"),
    ).toBe("0.45");

    // Hover the open-ended phase.
    fireEvent.pointerMove(g, { clientX: 232 + 13.14 * 20, clientY: 50 });
    expect(
      container.querySelector('[data-slot="gantt-tooltip-panel"]'),
    ).toHaveTextContent("ongoing");

    // Left of the plot clears the hover.
    fireEvent.pointerMove(g, { clientX: 100, clientY: 10 });
    expect(
      container.querySelector('[data-slot="gantt-tooltip-panel"]'),
    ).toBeNull();
    fireEvent.pointerMove(g, { clientX: 300, clientY: 10 });
    fireEvent.pointerLeave(g);
    expect(container.querySelector('[data-slot="gantt-crosshair"]')).toBeNull();
  });

  it("uses custom tooltip content and outline pill", () => {
    const { container } = render(
      <GanttChart data={data} locale="en-US" today={TODAY}>
        <GanttTooltip
          animate={false}
          content={(point) => <span>Custom {point.row.name}</span>}
          datePillVariant="outline"
        />
        <GanttAxis hoverEffect="fade" />
      </GanttChart>,
    );
    fireEvent.pointerMove(grid(container), { clientX: 30, clientY: 100 });
    expect(screen.getByText("Custom Launch")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="gantt-date-pill"]'),
    ).toHaveClass("border");
  });

  it("hides the tooltip pieces that are turned off", () => {
    const { container } = render(
      <GanttChart data={data} today={TODAY}>
        <GanttTooltip
          showBubble={false}
          showCrosshair={false}
          showDatePill={false}
        />
        <GanttAxis hoverEffect="highlight" />
      </GanttChart>,
    );
    fireEvent.pointerMove(grid(container), { clientX: 60, clientY: 10 });
    expect(
      container.querySelector('[data-slot="gantt-tooltip-panel"]'),
    ).toBeNull();
    expect(container.querySelector('[data-slot="gantt-crosshair"]')).toBeNull();
    expect(container.querySelector('[data-slot="gantt-date-pill"]')).toBeNull();
  });

  it("selects a bar on click and clears it on empty plot", () => {
    const onSelectedChange = vi.fn();
    const { container } = render(
      <FullChart onSelectedChange={onSelectedChange} />,
    );
    const bar = container.querySelector('[data-row-id="b"] [data-gantt-bar]');
    if (!bar) {
      throw new Error("no bar");
    }
    fireEvent.click(bar);
    expect(onSelectedChange).toHaveBeenLastCalledWith({
      rowId: "b",
      segment: 0,
    });
    fireEvent.click(grid(container));
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
  });

  it("pans by dragging and swallows the click that ends the drag", () => {
    const onSelectedChange = vi.fn();
    const { container } = render(
      <FullChart
        defaultSelected={{ rowId: "a", segment: 0 }}
        onSelectedChange={onSelectedChange}
      />,
    );
    const g = grid(container);
    // Ignored: other buttons, the label column, controls.
    fireEvent.pointerDown(g, { button: 1, clientX: 400 });
    fireEvent.pointerDown(g, { button: 0, clientX: 100 });
    fireEvent.pointerDown(todayChip(container), { button: 0, clientX: 400 });
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);

    fireEvent.pointerDown(g, { button: 0, clientX: 400, clientY: 10 });
    fireEvent.pointerMove(g, { clientX: 300, clientY: 10 });
    fireEvent.pointerUp(g);
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
    fireEvent.click(g);
    expect(onSelectedChange).not.toHaveBeenCalled();
    fireEvent.click(g);
    expect(onSelectedChange).toHaveBeenCalledWith(null);

    // A press without movement is a click.
    fireEvent.pointerDown(g, { button: 0, clientX: 400, clientY: 10 });
    fireEvent.pointerCancel(g);
  });

  it("zooms with Ctrl + wheel and pans with horizontal wheel", () => {
    const { container } = render(<FullChart />);
    const g = grid(container);
    fireEvent.wheel(g, { deltaY: 10 });
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);
    fireEvent.wheel(g, { clientX: 400, ctrlKey: true, deltaY: 100 });
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
    fireEvent.click(todayChip(container));
    fireEvent.wheel(g, { deltaY: 40, shiftKey: true });
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
    fireEvent.click(todayChip(container));
    fireEvent.wheel(g, { deltaX: 40, deltaY: 1 });
    expect(todayChip(container)).toHaveAccessibleName(GO_BACK);
  });

  it("ignores the wheel when not pannable", () => {
    const { container } = render(<FullChart pannable={false} />);
    fireEvent.wheel(grid(container), { ctrlKey: true, deltaY: 100 });
    expect(todayChip(container)).toHaveAccessibleName(SHOW_FEBRUARY);
  });
});

describe("GanttChart controls", () => {
  it("switches scale with the toggle, by click and arrows", () => {
    const onScaleChange = vi.fn();
    render(<FullChart onScaleChange={onScaleChange} />);
    const group = screen.getByRole("radiogroup", { name: "Time scale" });
    expect(screen.getByRole("radio", { name: "Month" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Week" }));
    expect(onScaleChange).toHaveBeenLastCalledWith("week");
    expect(screen.getByRole("radio", { name: "Week" })).toBeChecked();
    // Order is day, month, quarter, week; arrows wrap.
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(onScaleChange).toHaveBeenLastCalledWith("day");
    fireEvent.keyDown(group, { key: "ArrowUp" });
    expect(onScaleChange).toHaveBeenLastCalledWith("week");
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(onScaleChange).toHaveBeenLastCalledWith("month");
    fireEvent.keyDown(group, { key: "Tab" });
    expect(onScaleChange).toHaveBeenCalledTimes(5);
  });

  it("names the reveal period of every scale", () => {
    const { container, rerender } = render(<FullChart revealed scale="day" />);
    expect(todayChip(container)).toHaveAccessibleName(/hide previous week/);
    expect(todayChip(container)).toHaveAttribute("aria-pressed", "true");
    rerender(<FullChart scale="quarter" />);
    expect(todayChip(container)).toHaveAccessibleName(/show Q4 2025/);
  });

  it("reveals the previous period from the Today chip", () => {
    const onRevealedChange = vi.fn();
    const { container } = render(
      <FullChart onRevealedChange={onRevealedChange} />,
    );
    fireEvent.click(todayChip(container));
    expect(onRevealedChange).toHaveBeenCalledWith(true);
    expect(todayChip(container)).toHaveAccessibleName(HIDE_FEBRUARY);
    expect(todayChip(container)).toHaveAttribute("aria-pressed", "true");
  });

  it("pins the Today chip when today is out of view", () => {
    const { container } = render(<FullChart today="2026-06-01" />);
    // Data now sits in the past: Launch is visible, the rest are pills.
    expect(todayChip(container)).toBeInTheDocument();
    const g = grid(container);
    fireEvent.keyDown(g, { key: "PageDown" });
    fireEvent.keyDown(g, { key: "PageDown" });
    // Today is left of the view: pinned to the left edge.
    expect(todayChip(container).className).not.toContain("-translate-x-");
    expect(todayChip(container).querySelector("svg")).not.toBeNull();
    fireEvent.keyDown(g, { key: "PageUp" });
    fireEvent.keyDown(g, { key: "PageUp" });
    fireEvent.keyDown(g, { key: "PageUp" });
    expect(todayChip(container).className).toContain("-translate-x-full");
  });

  it("works as a controlled toggle outside a chart", () => {
    const onValueChange = vi.fn();
    render(
      <GanttScaleToggle
        formatLabel={(s) => s.toUpperCase()}
        onValueChange={onValueChange}
        scales={["day", "week"]}
        value="week"
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "DAY" }));
    expect(onValueChange).toHaveBeenCalledWith("day");
    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowDown" });
    expect(onValueChange).toHaveBeenLastCalledWith("day");
  });

  it("renders the header outside a chart", () => {
    render(<GanttHeader>Head</GanttHeader>);
    expect(screen.getByText("Head")).toHaveAttribute(
      "data-slot",
      "gantt-header",
    );
  });
});

describe("GanttDependencies", () => {
  it("removes the selected bar's links", () => {
    const onDisconnect = vi.fn();
    const { container } = render(
      <FullChart
        defaultSelected={{ rowId: "b", segment: 0 }}
        onDisconnect={onDisconnect}
      />,
    );
    const remove = screen.getByRole("button", {
      name: "Remove dependency from Design to Build",
    });
    fireEvent.pointerDown(remove);
    fireEvent.click(remove);
    expect(onDisconnect).toHaveBeenCalledWith({
      source: "a",
      target: "b",
      type: "FS",
    });
    expect(
      screen.getByRole("button", {
        name: "Remove dependency from Build to Launch",
      }),
    ).toBeInTheDocument();
    expect(container.querySelector("path[stroke-dasharray]")).not.toBeNull();
  });

  it("draws a new link by dragging a handle onto another row", () => {
    const onConnect = vi.fn();
    const { container } = render(<FullChart onConnect={onConnect} />);
    const handles = container.querySelectorAll<HTMLButtonElement>(
      'button[title="Drag to add dependency"]',
    );
    // Archive is offscreen but still has a handle; all four rows have segments.
    expect(handles).toHaveLength(4);
    const [, handle] = handles;
    fireEvent.pointerDown(handle, { clientX: 50, clientY: 60 });
    expect(
      container.querySelector('[data-slot="gantt-connect-preview"]'),
    ).not.toBeNull();
    fireEvent.pointerMove(handle, { clientX: 60, clientY: 10 });
    fireEvent.click(handle);
    fireEvent.pointerUp(handle);
    expect(onConnect).toHaveBeenCalledWith({
      source: "a",
      target: "b",
      type: "FS",
    });
    expect(
      container.querySelector('[data-slot="gantt-connect-preview"]'),
    ).toBeNull();

    // Released over its own row: no link.
    fireEvent.pointerDown(handle, { clientX: 50, clientY: 60 });
    fireEvent.pointerMove(handle, { clientX: 60, clientY: 60 });
    fireEvent.pointerUp(handle);
    expect(onConnect).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(handle, { clientX: 50, clientY: 60 });
    fireEvent.pointerCancel(handle);
    expect(
      container.querySelector('[data-slot="gantt-connect-preview"]'),
    ).toBeNull();
    // Moving without a drag does nothing.
    fireEvent.pointerMove(handle, { clientX: 60, clientY: 10 });
    expect(onConnect).toHaveBeenCalledTimes(1);
  });

  it("draws bump curves with dot markers and no end marker", () => {
    const { container } = render(
      <GanttChart data={data} today={TODAY}>
        <GanttDependencies
          curve="bump"
          highlightOnHover={false}
          markerEnd="none"
          markerStart="dot"
        />
        <GanttDependencies corner="bevel" markerEnd="dot" />
      </GanttChart>,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
    const paths = [...container.querySelectorAll("path")].map((p) =>
      p.getAttribute("d"),
    );
    expect(paths.some((d) => d?.includes(" C"))).toBe(true);
  });

  it("animates the selected link's dashes and stops after the limit", () => {
    vi.useFakeTimers();
    mockReducedMotion(false);
    const { container } = render(
      <GanttChart
        animate={false}
        data={data}
        defaultSelected={{ rowId: "b", segment: 0 }}
        today={TODAY}
      >
        <GanttDependencies activeStrokeDasharray="4 2" />
      </GanttChart>,
    );
    expect(
      container.querySelectorAll('[data-mark="gantt-link"][data-active]'),
    ).toHaveLength(2);
    act(() => {
      vi.advanceTimersByTime(AUTO_PLAY_LIMIT_MS + 10);
    });
    expect(
      container.querySelectorAll('[data-mark="gantt-link"] path'),
    ).toHaveLength(4);
  });
});

describe("Gantt parts and helpers", () => {
  it("draws deadline variants", () => {
    const { container } = render(
      <GanttChart data={data} today={TODAY}>
        <GanttDeadline
          date="2026-03-28"
          endDate="2026-04-02"
          fade={false}
          fillType="gradient"
          label="Late"
          labelPosition="bottom"
        />
        <GanttDeadline date="2026-03-06" fillType="solid" showLine={false} />
        <GanttDeadline date="2026-03-06" fillType="none" />
        <GanttDeadline date="bad" />
        <GanttWeekends fillType="solid" />
        <GanttWeekends minDayWidth={100} />
        <GanttGrid fadeVertical="bottom" tiers={["quarter", "day"]} />
      </GanttChart>,
    );
    expect(screen.getByText("Late")).toHaveAttribute("text-anchor", "end");
    expect(
      container.querySelectorAll('[data-mark="gantt-deadline-region"]'),
    ).toHaveLength(2);
    expect(
      container.querySelectorAll('[data-slot="gantt-weekends"]'),
    ).toHaveLength(1);
  });

  it("labels axis ticks per tier", () => {
    let label = "";
    function Probe() {
      const chart = useGantt();
      label = [
        ganttTickLabel(chart, new Date(2026, 3, 1), "quarter", false),
        ganttTickLabel(chart, new Date(2026, 3, 1), "month", true),
        ganttTickLabel(chart, new Date(2026, 0, 1), "month", false),
        ganttTickLabel(chart, new Date(2026, 3, 1), "month", false),
        ganttTickLabel(chart, new Date(2026, 3, 6), "week", false),
        ganttTickLabel(chart, new Date(2026, 3, 6), "day", false),
      ].join("|");
      return null;
    }
    const ProbePart = ganttPart(() => {
      const hover = useGanttHover();
      return hover ? null : <Probe />;
    });
    const { container } = render(
      <GanttChart data={data} locale="en-US" today={TODAY}>
        <ProbePart />
        <GanttAxis
          formatLabel={(date, tier) => `${tier}-${date.getDate()}`}
          tiers={["month", "week", "day"]}
        />
        <GanttAxis position="top" tiers={["quarter"]} />
      </GanttChart>,
    );
    expect(label).toBe("Q2 2026|Apr 2026|Jan 2026|Apr|Apr 6|6");
    expect(screen.getAllByText("week-8").length).toBeGreaterThan(0);
    expect(
      container.querySelector('[data-slot="gantt-axis"] [data-tier="day"]'),
    ).not.toBeNull();
  });

  it("resolves kind paint", () => {
    expect(ganttKinds(config, ["design", "extra", undefined])).toEqual([
      "build",
      "design",
      "qa",
      "review",
      "extra",
    ]);
    const kinds = ganttKinds(config);
    const build = resolveGanttPaint(config, kinds, "build", "p");
    expect(build.fill).toBe("url(#p-kind-0-g)");
    const qa = resolveGanttPaint(config, kinds, "qa", "p");
    expect(qa.patternFill).toBeDefined();
    expect(qa.strokeDasharray).toBe("3 2");
    expect(qa.color).toBe("negative");
    const review = resolveGanttPaint(config, kinds, "review", "p");
    expect(review.fillOpacity).toBe(0.18);
    const fallback = resolveGanttPaint(config, kinds, undefined, "p");
    expect(fallback.kind).toBe("default");
    expect(fallback.label).toBe("");
    const bare = resolveGanttPaint({}, [], "x", "p");
    expect(bare.fill).not.toBe("none");
    const strokeOnly = resolveGanttPaint(
      { s: { stroke: "positive" } },
      ["s"],
      "s",
      "p",
    );
    expect(strokeOnly.fill).toBe("none");
    expect(strokeOnly.color).toBe("positive");
    const patternOnly = resolveGanttPaint(
      { s: { pattern: "dots" } },
      ["s"],
      "s",
      "p",
    );
    expect(patternOnly.color).toBe("comparison");
    expect(ganttLegendItems(config).map((i) => i.label)).toEqual([
      "build",
      "Design work",
      "qa",
      "review",
    ]);
  });

  it("draws swatches inside and outside a chart", () => {
    const { container } = render(
      <>
        <GanttSwatch config={config} kind="qa" size={16} />
        <GanttLegendMarker kind="anything" />
      </>,
    );
    const swatches = container.querySelectorAll('[data-slot="gantt-swatch"]');
    expect(swatches).toHaveLength(2);
    expect(swatches[0]).toHaveAttribute("width", "16");
    expect(swatches[0].querySelectorAll("rect")).toHaveLength(3);
  });

  it("knows its parts and its context", () => {
    expect(isGanttPart(<GanttBars />)).toBe(true);
    expect(isGanttPart(<div />)).toBe(false);
    expect(() => renderHook(() => useGantt())).toThrow(
      "useGantt must be used inside GanttChart.",
    );
    expect(renderHook(() => useOptionalGantt()).result.current).toBeNull();
  });
});

describe("gantt-locale", () => {
  it("reads the first day of the week", () => {
    expect(ganttLocaleWeekStart("en-US")).toBe(0);
    expect(ganttLocaleWeekStart("en-GB")).toBe(1);
    expect(ganttLocaleWeekStart("!!")).toBe(0);
  });

  it("falls back to the weekInfo accessor or Sunday", () => {
    const Original = Intl.Locale;
    class WeekInfoLocale {
      weekInfo = { firstDay: 6 };
    }
    class NoWeekLocale {}
    const setLocale = (value: unknown) =>
      Object.defineProperty(Intl, "Locale", {
        configurable: true,
        value,
        writable: true,
      });
    try {
      setLocale(WeekInfoLocale);
      expect(ganttLocaleWeekStart("x")).toBe(6);
      setLocale(NoWeekLocale);
      expect(ganttLocaleWeekStart("x")).toBe(0);
    } finally {
      setLocale(Original);
    }
  });

  it("merges refs", () => {
    const objectRef = createRef<HTMLDivElement>();
    const fnRef = vi.fn();
    const { result } = renderHook(() => useMergedRefs(objectRef, fnRef));
    const node = document.createElement("div");
    result.current(node);
    expect(objectRef.current).toBe(node);
    expect(fnRef).toHaveBeenCalledWith(node);
    const { result: none } = renderHook(() =>
      useMergedRefs<HTMLDivElement>(undefined, undefined),
    );
    expect(() => none.current(node)).not.toThrow();
  });
});

describe("useAutoPlayLimit", () => {
  it("expires after the limit and resets when restarted", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ active, key }) => useAutoPlayLimit(active, key, 100),
      { initialProps: { active: true, key: 1 } },
    );
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe(true);
    rerender({ active: true, key: 2 });
    expect(result.current).toBe(false);
    rerender({ active: false, key: 2 });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe(false);
  });
});
