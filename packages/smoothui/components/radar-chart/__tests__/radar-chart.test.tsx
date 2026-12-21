import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "../../../test-utils/render";
import {
  RadarArea,
  RadarAxis,
  RadarChart,
  type RadarDatum,
  RadarGrid,
  RadarLabels,
  type RadarMetric,
  useRadar,
} from "../index";

const METRICS: RadarMetric[] = [
  { key: "speed", label: "Speed" },
  { key: "power", label: "Power" },
  { key: "range", label: "Range" },
  { key: "comfort", label: "Comfort" },
  { key: "price", label: "Price" },
];

const DATA: RadarDatum[] = [
  {
    label: "Model A",
    values: { comfort: 60, power: 70, price: 50, range: 90, speed: 80 },
  },
  {
    color: "positive",
    label: "Model B",
    values: { comfort: 85, power: 55, price: 75, range: 65, speed: 150 },
  },
];

const originalMatchMedia = window.matchMedia;

function setReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    addEventListener: () => undefined,
    addListener: () => undefined,
    dispatchEvent: () => false,
    matches: reduce && query.includes("reduce"),
    media: query,
    onchange: null,
    removeEventListener: () => undefined,
    removeListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  setReducedMotion(true);
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Cars(props: Partial<React.ComponentProps<typeof RadarChart>>) {
  return (
    <RadarChart
      data={DATA}
      locale="en-US"
      metrics={METRICS}
      size={400}
      summary="Two models on five metrics"
      {...props}
    >
      <RadarGrid />
      <RadarAxis />
      <RadarLabels />
      {DATA.map((d, i) => (
        <RadarArea index={i} key={d.label} />
      ))}
    </RadarChart>
  );
}

const areas = (container: HTMLElement) =>
  container.querySelectorAll('[data-slot="chart-radar-area"]');

describe("RadarChart", () => {
  it("draws the web, the axes, the labels and one polygon per series", () => {
    const { container } = render(<Cars />);
    expect(
      container.querySelectorAll('[data-mark="radar-level"]'),
    ).toHaveLength(5);
    expect(container.querySelectorAll('[data-mark="radar-axis"]')).toHaveLength(
      5,
    );
    expect(
      Array.from(container.querySelectorAll('[data-mark="radar-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["Speed", "Power", "Range", "Comfort", "Price"]);
    expect(container.querySelectorAll('[data-mark="radar-area"]')).toHaveLength(
      2,
    );
    expect(
      container.querySelectorAll('[data-mark="radar-point"]'),
    ).toHaveLength(10);
    // Radius = 400 / 2 - 60 = 140; speed sits on 12 o'clock.
    const first = container.querySelector(
      '[data-mark="radar-point"][data-metric="speed"]',
    );
    expect(first).toHaveAttribute("cy", "-112");
    // Values above maxValue clamp to the outer level.
    const clamped = areas(container)[1].querySelector('[data-metric="speed"]');
    expect(clamped).toHaveAttribute("cy", "-140");
    expect(
      Array.from(
        container.querySelectorAll('[data-slot="chart-radar-grid"] text'),
      ).map((t) => t.textContent),
    ).toEqual(["20", "40", "60", "80", "100"]);
  });

  it("moves between metrics with left and right and series with up and down", () => {
    render(<Cars />);
    const plot = screen.getByRole("group");
    const status = screen.getByRole("status");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(status).toHaveTextContent("Speed: Model A 80, Model B 150");
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(status).toHaveTextContent("Speed: Model A 80");
    expect(status).not.toHaveTextContent("Model B");
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(status).toHaveTextContent("Speed: Model B 150");
    fireEvent.keyDown(plot, { key: "End" });
    expect(status).toHaveTextContent("Price: Model B 75");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(status).toHaveTextContent("");
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(status).toHaveTextContent(
      "Model B: Speed 150, Power 55, Range 65, Comfort 85, Price 75",
    );
    fireEvent.keyDown(plot, { key: "q" });
    expect(status).toHaveTextContent("Model B:");
  });

  it("highlights the keyboard metric on its axis, label and points", () => {
    const { container } = render(<Cars />);
    fireEvent.keyDown(screen.getByRole("group"), { key: "ArrowRight" });
    const label = container.querySelector('[data-mark="radar-label"]');
    expect(label).toHaveAttribute("font-weight", "600");
    const point = container.querySelector('[data-mark="radar-point"]');
    expect(point).toHaveAttribute("r", "5");
  });

  it("switches series on hover after a delay and clears on leave", () => {
    vi.useFakeTimers();
    const onHoverChange = vi.fn();
    const { container } = render(
      <Cars hoverChangeDelayMs={200} onHoverChange={onHoverChange} />,
    );
    const polygons = container.querySelectorAll('[data-mark="radar-area"]');
    fireEvent.pointerEnter(polygons[0]);
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
    fireEvent.pointerEnter(polygons[0]);
    fireEvent.pointerEnter(polygons[1]);
    expect(onHoverChange).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    fireEvent.pointerLeave(screen.getByRole("group"));
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("switches at once without a delay", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <Cars hoverChangeDelayMs={0} onHoverChange={onHoverChange} />,
    );
    const points = container.querySelectorAll('[data-mark="radar-point"]');
    fireEvent.pointerEnter(points[0]);
    fireEvent.pointerEnter(points[7]);
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
  });

  it("locks a series on point click until the pointer leaves", () => {
    const onPointClick = vi.fn();
    const onHoverChange = vi.fn();
    const { container } = render(
      <Cars
        hoverChangeDelayMs={0}
        onHoverChange={onHoverChange}
        onPointClick={onPointClick}
      />,
    );
    const points = container.querySelectorAll('[data-mark="radar-point"]');
    fireEvent.click(points[6]);
    expect(onPointClick).toHaveBeenCalledWith(1, "power");
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    fireEvent.pointerEnter(points[0]);
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    fireEvent.pointerLeave(screen.getByRole("group"));
    fireEvent.pointerEnter(points[0]);
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
  });

  it("only reports the click when locking is off", () => {
    const onPointClick = vi.fn();
    const onHoverChange = vi.fn();
    const { container } = render(
      <Cars
        lockOnPointClick={false}
        onHoverChange={onHoverChange}
        onPointClick={onPointClick}
      />,
    );
    fireEvent.click(container.querySelectorAll('[data-mark="radar-point"]')[2]);
    expect(onPointClick).toHaveBeenCalledWith(0, "range");
    expect(onHoverChange).not.toHaveBeenCalled();
  });

  it("dims the other series and grows the active fill", () => {
    const { container } = render(<Cars hoveredIndex={0} />);
    const polygons = container.querySelectorAll('[data-mark="radar-area"]');
    expect(polygons[0].getAttribute("fill")).toContain("32%");
    expect(polygons[1].getAttribute("fill")).toContain("18%");
  });

  it("makes a metric active when an interactive label is hovered", () => {
    const { container } = render(
      <RadarChart data={DATA} metrics={METRICS} size={400}>
        <RadarLabels fontSize={12} interactive offset={10} />
      </RadarChart>,
    );
    const [, , label] = container.querySelectorAll('[data-mark="radar-label"]');
    fireEvent.pointerEnter(label);
    expect(label).toHaveAttribute("font-weight", "600");
    expect(screen.getByRole("status")).toHaveTextContent("Range:");
    fireEvent.pointerLeave(label);
    expect(label).not.toHaveAttribute("font-weight");
  });

  it("draws a polygon web, custom strokes, dither, glow and no points", () => {
    const { container } = render(
      <RadarChart
        data={DATA}
        hoveredIndex={1}
        levels={3}
        maxValue={0}
        metrics={METRICS}
        size={400}
      >
        <RadarGrid shape="polygon" showLabels={false} stroke="muted" />
        <RadarAxis stroke="muted" />
        <RadarArea dither index={0} showPoints={false} />
        <RadarArea fill="url(#x)" index={1} showGlow />
        <RadarArea index={5} />
      </RadarChart>,
    );
    const levels = container.querySelectorAll('[data-mark="radar-level"]');
    expect(levels).toHaveLength(3);
    expect(levels[0].tagName.toLowerCase()).toBe("polygon");
    expect(
      container.querySelector('[data-slot="chart-radar-grid"] text'),
    ).toBeNull();
    const polygons = container.querySelectorAll('[data-mark="radar-area"]');
    expect(polygons[0].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(polygons[1].getAttribute("fill")).toBe("url(#x)");
    expect(
      areas(container)[0].querySelectorAll('[data-mark="radar-point"]'),
    ).toHaveLength(0);
    expect(container.querySelector("polygon[filter]")).not.toBeNull();
  });

  it("falls back to circles below three metrics and hides the grid without room", () => {
    const { container } = render(
      <RadarChart
        data={[{ label: "One", values: { a: "x" as unknown as number } }]}
        metrics={METRICS.slice(0, 2)}
        size={400}
      >
        <RadarGrid shape="polygon" />
      </RadarChart>,
    );
    expect(
      container.querySelector("circle[data-mark='radar-level']"),
    ).not.toBeNull();
    fireEvent.keyDown(screen.getByRole("group"), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("Speed: One –");
    const { container: tiny } = render(
      <RadarChart data={DATA} margin={200} metrics={METRICS} size={300}>
        <RadarGrid />
      </RadarChart>,
    );
    expect(tiny.querySelector('[data-slot="chart-radar-grid"]')).toBeNull();
  });

  it("is not focusable without metrics and ignores bad data", () => {
    render(
      <RadarChart
        data={undefined as unknown as RadarDatum[]}
        metrics={undefined as unknown as RadarMetric[]}
        size={300}
      />,
    );
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex");
  });

  it("is a static image when not interactive", () => {
    const onPointClick = vi.fn();
    const { container } = render(
      <Cars interactive={false} onPointClick={onPointClick} />,
    );
    expect(screen.getByRole("img")).toBeInTheDocument();
    fireEvent.click(
      container.querySelector('[data-mark="radar-point"]') as Element,
    );
    expect(onPointClick).not.toHaveBeenCalled();
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Cars status="loading" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading chart");
    rerender(<Cars status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Cars onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("translates the keyboard hint and formats values", () => {
    render(
      <Cars
        messages={{ radarKeyboardHint: "Usa las flechas" }}
        valueFormat={{ style: "percent" }}
      />,
    );
    expect(screen.getByText("Usa las flechas")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("group"), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("80%");
  });

  it("grows the web from the centre unless motion is reduced", async () => {
    setReducedMotion(false);
    const { container } = render(<Cars enterDurationMs={40} />);
    const axis = container.querySelector('[data-mark="radar-axis"]');
    expect(Number(axis?.getAttribute("y2"))).toBeGreaterThan(-140);
    await waitFor(() => expect(axis).toHaveAttribute("y2", "-140"));
  });

  it("throws when a part is used outside the chart", () => {
    function Orphan() {
      useRadar();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(/RadarChart/);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Cars />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
