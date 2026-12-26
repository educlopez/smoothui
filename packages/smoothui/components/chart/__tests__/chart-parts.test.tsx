import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import LineChart, { Line } from "../../line-chart";
import {
  ChartBackground,
  ChartBand,
  ChartBrush,
  ChartBrushLayout,
  type ChartBrushSelection,
  ChartCallout,
  ChartDeadline,
  ChartGrid,
  ChartLegend,
  ChartLegendItem,
  ChartLegendLabel,
  ChartLegendMarker,
  ChartLegendProgress,
  ChartLegendValue,
  type ChartMarker,
  ChartMarkers,
  ChartProjectionLine,
  ChartReferenceArea,
  ChartTooltip,
  ChartTrendLine,
  ChartWeekends,
  ChartXAxis,
  ChartYAxis,
  LineBackdrop,
  MarkerTooltipContent,
  PatternPreset,
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo,
  useActiveMarkers,
  useChartSelection,
} from "../index";
import {
  days,
  hoverPlot,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "./chart-test-utils";

const DATES = days(21);
const rows = DATES.map((date, i) => ({
  date,
  high: 140 + i * 6,
  low: 80 + i * 4,
  revenue: 100 + i * 5 + (i % 3) * 4,
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("ChartBrush", () => {
  it("renders two slider handles over the strip", () => {
    const onSelectionChange = vi.fn();
    render(
      <LineChart data={rows} height={56} interactive={false}>
        <Line dataKey="revenue" />
        <ChartBrush onSelectionChange={onSelectionChange} />
      </LineChart>,
    );
    const [start, end] = screen.getAllByRole("slider");
    expect(start).toHaveAttribute("aria-valuenow", "0");
    expect(end).toHaveAttribute("aria-valuenow", String(rows.length - 1));
    expect(screen.getByRole("group", { name: /range/i })).toBeInTheDocument();
  });

  it("moves the handles with the keyboard", () => {
    const onSelectionChange = vi.fn();
    render(
      <LineChart data={rows} height={56} interactive={false}>
        <Line dataKey="revenue" />
        <ChartBrush onSelectionChange={onSelectionChange} />
      </LineChart>,
    );
    const [start, end] = screen.getAllByRole("slider");
    fireEvent.keyDown(start, { key: "ArrowRight" });
    expect(start).toHaveAttribute("aria-valuenow", "1");
    fireEvent.keyDown(start, { key: "PageUp" });
    expect(start).toHaveAttribute("aria-valuenow", "3");
    fireEvent.keyDown(start, { key: "End" });
    expect(start).toHaveAttribute("aria-valuenow", String(rows.length - 2));
    fireEvent.keyDown(start, { key: "Home" });
    expect(start).toHaveAttribute("aria-valuenow", "0");
    fireEvent.keyDown(end, { key: "ArrowLeft" });
    expect(end).toHaveAttribute("aria-valuenow", String(rows.length - 2));
    fireEvent.keyDown(end, { key: "PageDown" });
    fireEvent.keyDown(end, { key: "Home" });
    expect(end).toHaveAttribute("aria-valuenow", "1");
    fireEvent.keyDown(end, { key: "End" });
    expect(end).toHaveAttribute("aria-valuenow", String(rows.length - 1));
    fireEvent.keyDown(end, { key: "x" });
    const last = onSelectionChange.mock.lastCall?.[0] as ChartBrushSelection;
    expect(last.start).toEqual(DATES[0]);
    expect(last.end).toEqual(DATES.at(-1));
  });

  it("drags a handle, pans the window and recentres on the track", () => {
    const onSelectionChange = vi.fn();
    const { container } = render(
      <LineChart data={rows} height={56} interactive={false}>
        <Line dataKey="revenue" />
        <ChartBrush
          initialSelection={{ end: DATES[10], start: DATES[5] }}
          onSelectionChange={onSelectionChange}
          selectionPattern={{ preset: "dots" }}
        />
      </LineChart>,
    );
    const [start, end] = screen.getAllByRole("slider");
    expect(start).toHaveAttribute("aria-valuenow", "5");
    expect(end).toHaveAttribute("aria-valuenow", "10");
    const windowEl = container.querySelector(
      '[data-slot="chart-brush-window"]',
    ) as HTMLElement;
    expect(windowEl.querySelector("pattern")).toBeTruthy();

    fireEvent.pointerDown(start, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(start, { clientX: -2000, pointerId: 1 });
    fireEvent.pointerUp(start, { pointerId: 1 });
    expect(start).toHaveAttribute("aria-valuenow", "0");

    fireEvent.pointerDown(end, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(end, { clientX: 2000, pointerId: 1 });
    fireEvent.pointerUp(end, { pointerId: 1 });
    expect(end).toHaveAttribute("aria-valuenow", String(rows.length - 1));

    fireEvent.keyDown(start, { key: "End" });
    fireEvent.pointerDown(windowEl, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(windowEl, { clientX: -5000, pointerId: 1 });
    fireEvent.pointerUp(windowEl, { pointerId: 1 });
    expect(start).toHaveAttribute("aria-valuenow", "0");
    // A move without a press does nothing.
    fireEvent.pointerMove(windowEl, { clientX: 500, pointerId: 1 });
    expect(start).toHaveAttribute("aria-valuenow", "0");

    const track = container.querySelector(
      '[data-slot="chart-brush"]',
    ) as HTMLElement;
    fireEvent.pointerDown(track, { clientX: 5000, pointerId: 1 });
    expect(end).toHaveAttribute("aria-valuenow", String(rows.length - 1));
    expect(start).toHaveAttribute("aria-valuenow", String(rows.length - 2));
  });

  it("follows a controlled selection", () => {
    render(
      <LineChart data={rows} height={56} interactive={false}>
        <Line dataKey="revenue" />
        <ChartBrush
          aria-label="Zoom"
          blurPx={0}
          fadeOuterEdges={false}
          selection={{ end: DATES[2], start: DATES[8] }}
        />
      </LineChart>,
    );
    const [start, end] = screen.getAllByRole("slider");
    expect(start).toHaveAttribute("aria-valuenow", "2");
    expect(end).toHaveAttribute("aria-valuenow", "8");
    expect(screen.getByRole("group", { name: "Zoom" })).toBeInTheDocument();
  });

  it("zooms the main chart through ChartBrushLayout", () => {
    function Zoom() {
      return (
        <ChartBrushLayout
          brushStrip={(layout) => (
            <LineChart data={rows} height={56} interactive={false}>
              <Line dataKey="revenue" />
              <ChartBrush
                onSelectionChange={layout.onBrushSelectionChange}
                selection={layout.brushSelection ?? undefined}
              />
            </LineChart>
          )}
          data={rows}
          enabled
          height={56}
        >
          {(layout) => (
            <LineChart
              aria-label="Main"
              data={rows}
              data-domain={layout.xDomain ? "zoomed" : "full"}
              xDomain={layout.xDomain}
              xDomainSlotCount={layout.xDomainSlotCount}
            >
              <Line dataKey="revenue" />
              <ChartXAxis />
            </LineChart>
          )}
        </ChartBrushLayout>
      );
    }
    const { container } = render(<Zoom />);
    expect(container.querySelector('[data-domain="full"]')).toBeTruthy();
    const [start] = screen.getAllByRole("slider");
    fireEvent.keyDown(start, { key: "PageUp" });
    expect(container.querySelector('[data-domain="zoomed"]')).toBeTruthy();
  });

  it("renders only the main chart when disabled", () => {
    const { container } = render(
      <ChartBrushLayout
        brushStrip={() => <p>strip</p>}
        data={rows}
        enabled={false}
        height={40}
      >
        {(layout) => <p>{layout.xDomain ? "zoom" : "main"}</p>}
      </ChartBrushLayout>,
    );
    expect(screen.getByText("main")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="chart-brush-strip"]'),
    ).toBeNull();
  });
});

describe("segment selection", () => {
  function SelectionReadout() {
    const selection = useChartSelection();
    return selection ? (
      <text data-testid="selection">
        {selection.startIndex}-{selection.endIndex}
      </text>
    ) : null;
  }

  function SegmentChart() {
    return (
      <LineChart aria-label="Revenue" data={rows}>
        <SegmentBackground />
        <Line dataKey="revenue" />
        <SegmentLineFrom />
        <SegmentLineTo variant="gradient" />
        <SegmentLineFrom variant="solid" />
        <SelectionReadout />
      </LineChart>
    );
  }

  it("selects a range with Shift and the arrows and clears it with Escape", () => {
    const { container } = render(<SegmentChart />);
    pressKey(container, "ArrowRight");
    fireEvent.keyDown(container.querySelector('[role="group"]') as Element, {
      key: "ArrowRight",
      shiftKey: true,
    });
    fireEvent.keyDown(container.querySelector('[role="group"]') as Element, {
      key: "ArrowRight",
      shiftKey: true,
    });
    expect(screen.getByTestId("selection")).toHaveTextContent("0-2");
    expect(
      container.querySelector('[data-slot="chart-segment-background"]'),
    ).toBeTruthy();
    expect(container.textContent).toMatch(/Selected/i);
    pressKey(container, "Escape");
    expect(screen.queryByTestId("selection")).toBeNull();
  });

  it("selects a range by dragging and clears it on a click", () => {
    const { container } = render(<SegmentChart />);
    const layer = container.querySelector(
      '[data-slot="chart-segment-layer"]',
    ) as HTMLElement;
    const capture = vi.fn().mockReturnValue(true);
    layer.hasPointerCapture = capture;
    fireEvent.pointerDown(layer, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(layer, { clientX: 200, pointerId: 1 });
    fireEvent.pointerUp(layer, { pointerId: 1 });
    expect(screen.getByTestId("selection").textContent).toMatch(/^0-\d+$/);

    fireEvent.pointerDown(layer, { clientX: 50, pointerId: 1 });
    fireEvent.pointerUp(layer, { pointerId: 1 });
    expect(screen.queryByTestId("selection")).toBeNull();
    capture.mockReturnValue(false);
    fireEvent.pointerLeave(layer, { pointerId: 1 });
    expect(liveRegionText(container)).toBe("");
  });
});

describe("annotations and backgrounds", () => {
  it("draws a band with every fill and edge option", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={3}>
        <ChartBand
          fadeEdges
          fill="chart-2"
          fillType="gradient"
          label="Range"
          lowerKey="low"
          upperKey="high"
        />
        <ChartBand
          fadeEdges={{ bottom: true, left: true }}
          fillType="pattern"
          lowerKey="low"
          lowerStroke={false}
          pattern="dots"
          upperKey="high"
          upperStroke={{ strokeDasharray: "2 2" }}
        />
        <ChartBand
          curve="linear"
          fadeEdges="right"
          lowerKey="high"
          negativeFill="negative"
          upperKey="low"
        />
        <ChartBand fadeEdges="left" lowerKey="low" upperKey="high" />
        <Line dataKey="revenue" name="Revenue" />
      </LineChart>,
    );
    expect(container.querySelectorAll('[data-slot="chart-band"]').length).toBe(
      4,
    );
    expect(liveRegionText(container)).toMatch(/Range \d+ – \d+/);
  });

  it("draws backgrounds, a line backdrop, weekends and a projection", () => {
    const projection = [
      { date: DATES.at(-1) as Date, value: 220 },
      { date: new Date(2026, 2, 28), value: 260 },
    ];
    const { container } = render(
      <LineChart data={rows} hoveredIndex={20}>
        <ChartBackground fadeHorizontal fadeVertical pattern="grid" />
        <ChartBackground
          color="chart-2"
          fadeHorizontal={false}
          fadeVertical={false}
          tileBackground="muted"
        />
        <ChartBackground pattern="none" />
        <ChartBackground showFill={false} />
        <ChartWeekends />
        <ChartWeekends align="centered" fillType="solid" utc />
        <LineBackdrop dataKey="revenue" />
        <LineBackdrop
          dataKey="revenue"
          side="above"
          stops={[{ color: "chart-2", offset: 0, opacity: 0.4 }]}
        />
        <Line dataKey="revenue" />
        <ChartProjectionLine
          areaFill="gradient"
          data={projection}
          showEndLabel
          showGuides
          showTargetMarker
          strokeStyle="gradient"
          target={250}
        />
        <ChartProjectionLine
          areaFill="pattern"
          curveKind="bezier"
          data={projection}
          endMarkerFill="none"
          formatEndLabel={(v) => `${v}!`}
          showEndLabel
        />
        <ChartProjectionLine areaFill="solid" data={projection} />
        <ChartProjectionLine data={[]} />
      </LineChart>,
    );
    expect(
      container.querySelectorAll('[data-slot="chart-background"]').length,
    ).toBe(2);
    expect(
      container.querySelectorAll('[data-mark="weekend"]').length,
    ).toBeGreaterThan(0);
    expect(
      container.querySelectorAll('[data-slot="chart-projection-line"]').length,
    ).toBeGreaterThan(0);
    expect(container.textContent).toContain("260!");
  });

  it("draws every reference area, deadline, callout and trend variant", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={6}>
        <PatternPreset id="hatch" preset="diagonal-up" />
        <ChartReferenceArea
          fadeEdges
          pattern="dots"
          showMarkers
          strokeStyle="dashed"
          x1={DATES[2]}
          x2={DATES[6]}
        />
        <ChartReferenceArea y1={120} y2={160} />
        <ChartReferenceArea ifOverflow="visible" x1={DATES[15]} />
        <ChartDeadline date={DATES[12]} fillType="gradient" label="Soft" />
        <ChartDeadline
          date={DATES[14]}
          endDate={DATES[18]}
          fillType="solid"
          labelPosition="bottom"
          showLine={false}
        />
        <ChartDeadline date={DATES[19]} fade={false} fillType="none" />
        <Line dataKey="revenue" />
        <ChartTrendLine dataKey="revenue" fadeEdges strokeStyle="gradient" />
        <ChartTrendLine dataKey="revenue" fadeEdges="left" />
        <ChartTrendLine dataKey="missing" />
        {(
          ["up", "down", "left", "right", "up-left", "down-right"] as const
        ).map((direction) => (
          <ChartCallout
            direction={direction}
            key={direction}
            label={direction}
            marker={direction === "up" ? "diamond" : "circle"}
            x={DATES[10]}
            y={150}
          />
        ))}
        <ChartCallout filled flip label="end" marker="none" x={DATES[20]} />
        <ChartXAxis hoverEffect="highlight" />
        <ChartYAxis formatLargeNumbers numTicks={3} />
        <ChartYAxis orientation="right" yAxisId="right" />
      </LineChart>,
    );
    expect(container.textContent).toContain("Soft");
    expect(container.textContent).toContain("down-right");
    expect(
      container.querySelectorAll('[data-slot="chart-trend-line"]').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("styles the grid and axes", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={4} status="ready">
        <ChartGrid
          fadeHorizontal
          fadeVertical
          hideHorizontalEdgeLines
          hideVerticalEdgeLines
          highlightRowValues={[150]}
          numTicksColumns={4}
          rowTickValues={[100, 150, 200]}
          vertical
        />
        <Line dataKey="revenue" />
        <ChartXAxis
          hoverEffect="fade"
          labels={["a", "b", "c"]}
          numTicks={{ base: 3, sm: 5 }}
        />
        <ChartXAxis tickMode="domain" />
        <ChartYAxis formatValue={(v) => `${v}u`} />
      </LineChart>,
    );
    expect(container.textContent).toContain("100u");
    expect(container.querySelector('[data-slot="chart-grid"]')).toBeTruthy();
  });
});

describe("markers", () => {
  const onClick = vi.fn();
  const markers: ChartMarker[] = [
    {
      date: DATES[4],
      description: "Sign-in errors",
      icon: <span>!</span>,
      title: "Incident",
    },
    {
      color: "positive",
      date: DATES[9],
      icon: <span>R</span>,
      onClick,
      title: "Release",
    },
    {
      date: DATES[9],
      href: "https://example.com",
      icon: <span>D</span>,
      target: "_blank",
      title: "Docs",
    },
    { date: DATES[9], icon: <span>X</span>, title: "Extra" },
  ];

  function ActiveMarkers() {
    const active = useActiveMarkers(markers);
    return <MarkerTooltipContent markers={active} />;
  }

  it("draws a badge per day and fans out a group", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={9}>
        <Line dataKey="revenue" />
        <ChartMarkers items={markers} />
        <ChartTooltip>
          <ActiveMarkers />
        </ChartTooltip>
      </LineChart>,
    );
    const single = screen.getByRole("button", {
      name: "Incident. Sign-in errors",
    });
    fireEvent.focus(single);
    expect(container.textContent).toContain("Sign-in errors");
    fireEvent.keyDown(single, { key: "Escape" });

    const group = screen.getByRole("button", { expanded: false });
    fireEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(container.textContent).toMatch(/\+1/);
    fireEvent.pointerLeave(group.parentElement as Element);
    expect(container.querySelectorAll('[data-mark="marker-line"]').length).toBe(
      2,
    );
  });

  it("draws nothing without markers in range", () => {
    const { container } = render(
      <LineChart data={rows}>
        <Line dataKey="revenue" />
        <ChartMarkers
          items={[{ date: new Date(2030, 0, 1), icon: null, title: "Later" }]}
          showLines={false}
        />
      </LineChart>,
    );
    expect(container.querySelector('[data-slot="chart-markers"]')).toBeNull();
  });
});

describe("legend", () => {
  it("lists custom items with values, shares and progress", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <ChartLegend
        items={[
          { color: "chart-1", label: "Direct", maxValue: 100, value: 60 },
          { colors: ["chart-2", "chart-3"], label: "Paid", value: 40 },
          { label: "Unknown" },
        ]}
        layout="column"
        onHoverChange={onHoverChange}
        title="Channels"
      >
        <ChartLegendItem>
          <ChartLegendMarker />
          <ChartLegendLabel />
          <ChartLegendValue formatPercentage={(p) => `${p}pc`} showPercentage />
          <ChartLegendValue formatValue={(v) => `${v} visits`} />
          <ChartLegendValue formatValue={{ style: "percent" }} showPercentage />
          <ChartLegendProgress height="md" />
        </ChartLegendItem>
      </ChartLegend>,
    );
    expect(screen.getByRole("list", { name: "Channels" })).toBeInTheDocument();
    expect(screen.getByText("60pc")).toBeInTheDocument();
    expect(screen.getByText("60 visits")).toBeInTheDocument();
    const items = container.querySelectorAll('[data-slot="chart-legend-item"]');
    fireEvent.pointerEnter(items[1]);
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    expect(items[0]).toHaveClass("opacity-40");
    fireEvent.pointerLeave(items[1]);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    const marker = items[1].querySelector(
      '[data-slot="chart-legend-marker"]',
    ) as HTMLElement;
    expect(marker.style.backgroundImage).toContain("linear-gradient");
  });

  it("follows a controlled hovered index", () => {
    const { container } = render(
      <ChartLegend
        hoveredIndex={0}
        items={[{ label: "A", value: 0 }, { label: "B" }]}
      />,
    );
    const items = container.querySelectorAll('[data-slot="chart-legend-item"]');
    expect(items[0]).toHaveAttribute("data-active", "true");
    fireEvent.pointerEnter(items[1]);
    expect(items[0]).toHaveAttribute("data-active", "true");
  });
});

describe("tooltip", () => {
  it("renders custom rows, content and indicator options", () => {
    const { container, rerender } = render(
      <LineChart data={rows} hoveredIndex={5}>
        <Line dataKey="revenue" name="Revenue" />
        <ChartTooltip
          dotVariant="halo"
          indicatorColor={() => "positive"}
          indicatorEnd="point"
          indicatorFadeEdges="top"
          rows={(point) => [
            {
              color: "chart-2",
              key: "custom",
              label: "Custom",
              value: point.index,
            },
          ]}
          showDatePill
        />
      </LineChart>,
    );
    expect(container.textContent).toContain("Custom");

    rerender(
      <LineChart data={rows} hoveredIndex={5}>
        <Line dataKey="revenue" name="Revenue" />
        <ChartTooltip
          content={(point) => <p>Row {point.index}</p>}
          dotVariant="ring"
          indicatorColor="negative"
          matchCrosshair
          showCrosshair={false}
          showDots={false}
        />
      </LineChart>,
    );
    expect(screen.getByText("Row 5")).toBeInTheDocument();
  });

  it("hides when nothing is active", () => {
    const { container } = render(
      <LineChart data={rows}>
        <Line dataKey="revenue" />
        <ChartTooltip />
      </LineChart>,
    );
    hoverPlot(container, 300);
    expect(liveRegionText(container)).not.toBe("");
  });
});

describe("chart root", () => {
  it("stacks, sizes and zooms", () => {
    function Zoomed() {
      const [domain, setDomain] = useState<[Date, Date] | undefined>(undefined);
      return (
        <>
          <button onClick={() => setDomain([DATES[2], DATES[8]])} type="button">
            zoom
          </button>
          <LineChart
            aspectRatio="3 / 1"
            data={rows}
            stacked
            tweenYDomainOnXDomainChange
            xDomain={domain}
            yDomain={[0, 400]}
          >
            <Line dataKey="low" />
            <Line dataKey="high" />
          </LineChart>
        </>
      );
    }
    const { container } = render(<Zoomed />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "zoom" }));
    });
    expect(container.querySelectorAll('[data-mark="line"]').length).toBe(2);
  });

  it("handles numbers and labels on the x axis", () => {
    const numeric = [0, 1, 2, 3].map((x) => ({ x, y: x * 2 }));
    const { container, rerender } = render(
      <LineChart data={numeric} hoveredIndex={1} xDataKey="x">
        <Line dataKey="y" />
        <ChartXAxis />
      </LineChart>,
    );
    expect(liveRegionText(container)).toBe("1: y 2");
    rerender(
      <LineChart
        data={[{ label: "Q1", y: 2 }]}
        hoveredIndex={0}
        xDataKey="label"
        yScaleDomainMax={10}
      >
        <Line dataKey="y" />
        <ChartXAxis />
      </LineChart>,
    );
    expect(liveRegionText(container)).toBe("Q1: y 2");
  });

  it("names the plot without also naming its layout wrapper", () => {
    const { container } = render(
      <LineChart aria-label="Revenue" data={rows} summary="Revenue grows">
        <Line dataKey="revenue" />
      </LineChart>,
    );
    const plot = container.querySelector('[aria-label="Revenue"]');
    expect(container.querySelectorAll('[aria-label="Revenue"]')).toHaveLength(
      1,
    );
    expect(plot).toHaveAttribute("aria-describedby");
    expect(container.querySelector('[data-slot="chart"]')).not.toHaveAttribute(
      "aria-label",
    );
  });

  it("has no axe violations with annotations", async () => {
    const { container } = render(
      <LineChart aria-label="Revenue" data={rows} summary="Revenue grows">
        <ChartGrid />
        <ChartBand label="Range" lowerKey="low" upperKey="high" />
        <Line dataKey="revenue" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartLegend />
      </LineChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
