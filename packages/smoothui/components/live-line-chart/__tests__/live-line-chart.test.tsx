import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { mockReducedMotion } from "../../chart/__tests__/chart-test-utils";
import LiveLineChart, {
  LiveGrid,
  LiveLine,
  LiveXAxis,
  LiveYAxis,
  useLiveLineChart,
} from "../index";

const NOW = 1_800_000_000;
const rising = Array.from({ length: 30 }, (_, i) => ({
  time: NOW - 29 + i,
  value: 100 + i * 2,
}));
const falling = rising.map((p, i) => ({ ...p, value: 200 - i * 3 }));
const flat = rising.map((p) => ({ ...p, value: 50 }));

let restore: () => void;
beforeEach(() => {
  // Motion's own `useReducedMotion` reads the media query once per module, so it is set to "no preference" for the
  // whole file; the still state comes from the chart's own hook.
  restore = mockReducedMotion(false);
});
afterEach(() => {
  restore();
  vi.useRealTimers();
});

function Full(props: Partial<React.ComponentProps<typeof LiveLineChart>>) {
  return (
    <LiveLineChart
      aria-label="Requests per second"
      data={rising}
      defaultPaused
      summary="Traffic climbs"
      value={158}
      {...props}
    >
      <LiveGrid />
      <LiveLine momentumColors />
      <LiveXAxis />
      <LiveYAxis />
    </LiveLineChart>
  );
}

describe("LiveLineChart", () => {
  it("draws the line, tip, badge and axes with a latest-value description", () => {
    const { container } = render(<Full />);
    const root = container.querySelector('[data-chart="live-line-chart"]');
    expect(root).toHaveAttribute("data-live", "paused");
    expect(container.querySelector('[data-mark="live-line"]')).toBeTruthy();
    expect(container.querySelector('[data-mark="live-area"]')).toBeTruthy();
    expect(container.querySelector('[data-part="badge"]')).toHaveTextContent(
      "158",
    );
    const img = screen.getByRole("img", { name: "Requests per second" });
    expect(img.getAttribute("aria-describedby")).toContain("summary");
    expect(screen.getByText("Latest value: 158")).toHaveClass("sr-only");
    expect(container.querySelector('[data-slot="live-line"]')).toHaveAttribute(
      "data-momentum",
      "up",
    );
  });

  it("reads the momentum down and flat", () => {
    const { container, rerender } = render(<Full data={falling} value={113} />);
    expect(container.querySelector('[data-slot="live-line"]')).toHaveAttribute(
      "data-momentum",
      "down",
    );
    rerender(<Full data={flat} value={50} />);
    expect(container.querySelector('[data-slot="live-line"]')).toHaveAttribute(
      "data-momentum",
      "flat",
    );
    rerender(<Full data={[{ time: NOW, value: 1 }]} value={1} />);
    expect(container.querySelector('[data-slot="live-line"]')).toHaveAttribute(
      "data-momentum",
      "flat",
    );
  });

  it("toggles pause with the button and reports it", () => {
    const onPausedChange = vi.fn();
    const { container } = render(
      <Full
        defaultPaused={false}
        messages={{ livePause: "Pausar", livePlay: "Reanudar" }}
        onPausedChange={onPausedChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    expect(
      container.querySelector('[data-chart="live-line-chart"]'),
    ).toHaveAttribute("data-live", "paused");
    fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
  });

  it("stays controlled when paused is passed", () => {
    const onPausedChange = vi.fn();
    render(<Full onPausedChange={onPausedChange} paused />);
    fireEvent.click(
      screen.getByRole("button", { name: "Resume live updates" }),
    );
    expect(onPausedChange).toHaveBeenCalledWith(false);
    expect(
      screen.getByRole("button", { name: "Resume live updates" }),
    ).toBeInTheDocument();
  });

  it("glides the tip while running and pulses", async () => {
    vi.useFakeTimers({ now: NOW * 1000 });
    const { container } = render(
      <Full defaultPaused={false} exaggerate lerpSpeed={0.5} />,
    );
    expect(
      container.querySelector('[data-chart="live-line-chart"]'),
    ).toHaveAttribute("data-live", "running");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(container.querySelector('[data-part="pulse"]')).toBeTruthy();
  });

  it("holds still under reduced motion and hides the pause button", () => {
    restore();
    restore = mockReducedMotion(true);
    const { container } = render(<Full defaultPaused={false} />);
    expect(
      container.querySelector('[data-chart="live-line-chart"]'),
    ).toHaveAttribute("data-live", "still");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes custom line, axis and format options", () => {
    function Readout() {
      const chart = useLiveLineChart();
      return <text data-testid="readout">{chart.momentum}</text>;
    }
    const { container } = render(
      <LiveLineChart
        data={rising}
        dataKey="value"
        height={200}
        margin={{ left: 4, right: 4 }}
        nowOffsetUnits={1}
        numXTicks={3}
        showPauseButton={false}
        value={158}
        valueFormat={{ maximumFractionDigits: 0, style: "percent" }}
        window={10}
      >
        <LiveGrid numTicks={3} />
        <LiveLine
          badge={false}
          dotSize={3}
          fill="url(#dots)"
          momentumColors={{ up: "chart-2" }}
          pulse={false}
          stroke="chart-3"
          strokeWidth={1}
        />
        <LiveLine dataKey="value" fill={false} formatValue={(v) => `${v}!`} />
        <LiveXAxis formatTime={(t) => `t${t % 100}`} />
        <LiveYAxis formatValue={(v) => `${v}v`} numTicks={2} position="right" />
        <Readout />
      </LiveLineChart>,
    );
    expect(screen.getByTestId("readout")).toHaveTextContent("up");
    expect(container.textContent).toMatch(/t\d+/);
    expect(container.textContent).toMatch(/\d+v/);
    expect(container.textContent).toContain("158!");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <LiveLineChart
        data={[]}
        loadingLabel="Connecting"
        status="loading"
        value={0}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Connecting");
    rerender(
      <LiveLineChart data={[]} onRetry={onRetry} status="error" value={0} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("throws outside a live chart", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<LiveLine />)).toThrow();
    spy.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Full />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
