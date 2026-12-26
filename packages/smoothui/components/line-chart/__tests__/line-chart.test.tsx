import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  ChartCallout,
  ChartDeadline,
  ChartGrid,
  ChartLegend,
  ChartMarkers,
  ChartReferenceArea,
  ChartTooltip,
  ChartTrendLine,
  ChartXAxis,
  ChartYAxis,
} from "../../chart";
import {
  days,
  hoverPlot,
  leavePlot,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import LineChart, { Line } from "../index";

const DATES = days(12);
const rows = DATES.map((date, i) => ({
  date,
  goal: 1000 + i * 50,
  users: i === 5 ? null : 900 + i * 80,
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

function FullChart(props: Partial<React.ComponentProps<typeof LineChart>>) {
  return (
    <LineChart
      aria-label="Daily users against goal"
      data={rows}
      summary="Users grow through March."
      valueFormat={{ maximumFractionDigits: 0 }}
      {...props}
    >
      <ChartGrid />
      <ChartReferenceArea fill="negative" x1={DATES[3]} x2={DATES[5]} />
      <ChartDeadline date={DATES[10]} label="Freeze" />
      <Line dataKey="users" name="Users" showMarkers />
      <Line
        color="comparison"
        dataKey="goal"
        name="Goal"
        showHighlight={false}
        strokeDasharray="2 4"
      />
      <ChartTrendLine dataKey="users" strokeStyle="dashed" />
      <ChartCallout dataKey="users" label="Peak" x={DATES[11]} />
      <ChartMarkers
        items={[
          {
            date: DATES[4],
            description: "Outage",
            icon: <span>!</span>,
            title: "Incident",
          },
        ]}
      />
      <ChartXAxis />
      <ChartYAxis />
      <ChartTooltip />
      <ChartLegend />
    </LineChart>
  );
}

describe("LineChart", () => {
  it("draws one line per series with an accessible group", () => {
    const { container } = render(<FullChart />);
    const root = container.querySelector('[data-chart="line-chart"]');
    expect(root).toHaveAttribute("data-status", "ready");
    expect(container.querySelectorAll('[data-mark="line"]')).toHaveLength(2);
    const group = screen.getByRole("group", {
      name: "Daily users against goal",
    });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("Users grow through March.")).toHaveClass(
      "sr-only",
    );
    expect(group.getAttribute("aria-describedby")).toContain("summary");
  });

  it("lists series in the legend", () => {
    render(<FullChart />);
    expect(screen.getAllByText("Users").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Goal").length).toBeGreaterThan(0);
  });

  it("moves the active point with the keyboard and announces it", () => {
    const { container } = render(<FullChart />);
    expect(liveRegionText(container)).toBe("");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toContain("Users 900");
    expect(liveRegionText(container)).toContain("Goal 1,000");
    pressKey(container, "End");
    expect(liveRegionText(container)).toContain("Users 1,780");
    pressKey(container, "ArrowLeft");
    expect(liveRegionText(container)).toContain("Users 1,700");
    pressKey(container, "Home");
    expect(liveRegionText(container)).toContain("Users 900");
    pressKey(container, "Escape");
    expect(liveRegionText(container)).toBe("");
  });

  it("keeps a tapped point readable until blur and clears a cancelled touch", () => {
    const { container } = render(<FullChart />);
    const plot = container.querySelector(
      '[data-slot="chart-hit-area"]',
    ) as Element;
    const touch = { clientX: 0, pointerType: "touch" };
    fireEvent.pointerDown(plot, touch);
    fireEvent.pointerUp(plot, touch);
    fireEvent.pointerOut(plot, touch);
    expect(liveRegionText(container)).toContain("Users 900");
    fireEvent.blur(
      screen.getByRole("group", { name: "Daily users against goal" }),
    );
    expect(liveRegionText(container)).toBe("");
    fireEvent.pointerDown(plot, touch);
    fireEvent.pointerCancel(plot, touch);
    expect(liveRegionText(container)).toBe("");
  });

  it("reads a missing value as a dash", () => {
    const { container } = render(<FullChart />);
    pressKey(container, "Home");
    for (let i = 0; i < 5; i++) {
      pressKey(container, "ArrowRight");
    }
    expect(liveRegionText(container)).toContain("Users –");
  });

  it("ignores keys that do not navigate and clears on blur", () => {
    const { container } = render(<FullChart />);
    pressKey(container, "a");
    expect(liveRegionText(container)).toBe("");
    pressKey(container, "ArrowRight");
    fireEvent.blur(container.querySelector('[role="group"]') as Element);
    expect(liveRegionText(container)).toBe("");
  });

  it("follows the pointer and calls onHoverChange", () => {
    const onHoverChange = vi.fn();
    const { container } = render(<FullChart onHoverChange={onHoverChange} />);
    hoverPlot(container, 10_000);
    expect(onHoverChange).toHaveBeenLastCalledWith(rows.length - 1);
    leavePlot(container);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("renders the tooltip for a controlled active point", () => {
    const { container } = render(<FullChart hoveredIndex={2} />);
    expect(liveRegionText(container)).toContain("Users 1,060");
    expect(
      container.querySelector('[data-slot="chart-overlay"]')?.textContent,
    ).toContain("1,060");
  });

  it("formats values with locale and currency", () => {
    const { container } = render(
      <FullChart
        hoveredIndex={0}
        locale="de-DE"
        valueFormat={{ currency: "EUR", style: "currency" }}
      />,
    );
    expect(liveRegionText(container)).toMatch(/900,00\s€/);
  });

  it("uses a custom formatValue and messages", () => {
    const { container } = render(
      <FullChart
        formatValue={(v) => `${v} pts`}
        hoveredIndex={0}
        messages={{ activePoint: (label, values) => `[${label}] ${values}` }}
      />,
    );
    expect(liveRegionText(container)).toMatch(/^\[.+\] Users 900 pts/);
  });

  it("is a static image when not interactive", () => {
    const { container } = render(
      <LineChart aria-label="Static" data={rows} interactive={false}>
        <Line dataKey="users" />
      </LineChart>,
    );
    expect(screen.getByRole("img", { name: "Static" })).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="chart-hit-area"]'),
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="chart-live-region"]'),
    ).not.toBeInTheDocument();
  });

  it("draws line options: gradient, fade, glow, fill, dashed tail", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={3}>
        <Line
          connectNulls={false}
          curve="linear"
          dashFromIndex={8}
          dataKey="users"
          fadeEdges
          fill="url(#pattern)"
          glow
          strokeGradient={["positive", "negative"]}
        />
      </LineChart>,
    );
    expect(container.querySelector('[data-mark="line-tail"]')).toBeTruthy();
    expect(container.querySelector('[data-mark="area"]')).toHaveAttribute(
      "fill",
      "url(#pattern)",
    );
    expect(container.querySelector("linearGradient")).toBeTruthy();
    expect(container.querySelector("mask")).toBeTruthy();
    expect(container.querySelector("filter")).toBeTruthy();
    expect(
      container.querySelector('[data-slot="chart-highlight"]'),
    ).toBeTruthy();
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender, container } = render(
      <LineChart data={rows} loadingLabel="Fetching" status="loading">
        <Line dataKey="users" />
      </LineChart>,
    );
    expect(container.querySelector('[data-status="loading"]')).toBeTruthy();
    expect(screen.getByRole("status")).toHaveTextContent("Fetching");
    expect(
      container.querySelector('[data-slot="chart-state"]'),
    ).toHaveAttribute("aria-busy", "true");

    rerender(
      <LineChart data={[]} status="empty">
        <Line dataKey="users" />
      </LineChart>,
    );
    expect(screen.getByText("No data to show")).toBeInTheDocument();

    rerender(
      <LineChart data={rows} onRetry={onRetry} status="error">
        <Line dataKey="users" />
      </LineChart>,
    );
    expect(screen.getByText("The chart could not load")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("plays the reveal when motion is allowed", async () => {
    restore();
    restore = mockReducedMotion(false);
    vi.useFakeTimers();
    try {
      const { container } = render(
        <LineChart animationDuration={50} data={rows}>
          <Line dataKey="users" />
        </LineChart>,
      );
      const clip = container.querySelector("clipPath rect");
      expect(Number(clip?.getAttribute("width"))).toBeLessThan(10);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(500);
      });
      expect(container.querySelector('[data-mark="line"]')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(<FullChart />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
