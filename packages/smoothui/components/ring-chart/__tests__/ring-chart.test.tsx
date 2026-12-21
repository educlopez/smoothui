import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen, waitFor } from "../../../test-utils/render";
import {
  Ring,
  RingCenter,
  RingChart,
  type RingDatum,
  RingGrid,
  RingLabels,
  ringFraction,
  useRing,
} from "../index";

const DATA: RingDatum[] = [
  { label: "Move", maxValue: 600, value: 450 },
  { label: "Exercise", maxValue: 30, pattern: "dots", value: 30 },
  { color: "positive", label: "Stand", maxValue: 12, value: 3 },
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
  vi.restoreAllMocks();
});

function Activity(props: Partial<React.ComponentProps<typeof RingChart>>) {
  return (
    <RingChart
      data={DATA}
      locale="en-US"
      size={320}
      summary="Activity rings"
      {...props}
    >
      <RingGrid />
      {DATA.map((d, i) => (
        <Ring index={i} key={d.label} />
      ))}
      <RingLabels />
      <RingCenter />
    </RingChart>
  );
}

function rings(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<SVGPathElement>('[data-mark="ring"]'),
  );
}

describe("ringFraction", () => {
  it("clamps progress to 0–1 and guards bad maxima", () => {
    expect(ringFraction(undefined)).toBe(0);
    expect(ringFraction({ label: "a", maxValue: 0, value: 4 })).toBe(0);
    expect(ringFraction({ label: "a", maxValue: 10, value: Number.NaN })).toBe(
      0,
    );
    expect(ringFraction({ label: "a", maxValue: 10, value: 25 })).toBe(1);
    expect(ringFraction({ label: "a", maxValue: 10, value: -2 })).toBe(0);
    expect(ringFraction({ label: "a", maxValue: 8, value: 2 })).toBe(0.25);
  });
});

describe("RingChart", () => {
  it("draws one track and progress arc per ring, the first outermost", () => {
    const { container } = render(<Activity />);
    const arcs = rings(container);
    expect(arcs).toHaveLength(3);
    expect(container.querySelectorAll('[data-mark="ring-track"]')).toHaveLength(
      3,
    );
    expect(arcs.map((a) => Number(a.dataset.progress))).toEqual([
      0.75, 1, 0.25,
    ]);
    expect(arcs[1].getAttribute("fill")).toMatch(/-pattern\)$/);
    expect(arcs[2].getAttribute("fill")).toBe("var(--color-success)");
  });

  it("shows the total at rest and the ring on keyboard focus", () => {
    const { container } = render(<Activity />);
    const center = container.querySelector('[data-slot="chart-ring-center"]');
    expect(center).toHaveTextContent("Total");
    expect(center).toHaveTextContent("483");
    const plot = screen.getByRole("group");
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(center).toHaveTextContent("Move");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Move: 450 / 600, 75%",
    );
    fireEvent.keyDown(plot, { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("Stand: 3 / 12, 25%");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(center).toHaveTextContent("Total");
    fireEvent.keyDown(plot, { key: "Tab" });
    expect(center).toHaveTextContent("Total");
  });

  it("activates on pointer enter, dims the rest and clears on leave", () => {
    const onHoverChange = vi.fn();
    const { container } = render(<Activity onHoverChange={onHoverChange} />);
    const groups = container.querySelectorAll('[data-slot="chart-ring"]');
    fireEvent.pointerEnter(groups[2]);
    expect(onHoverChange).toHaveBeenLastCalledWith(2);
    const labels = container.querySelectorAll('[data-mark="ring-label"]');
    expect(Number(labels[0].getAttribute("opacity"))).toBeCloseTo(0.4);
    expect(Number(labels[2].getAttribute("opacity"))).toBeCloseTo(1);
    fireEvent.pointerLeave(screen.getByRole("group"));
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("draws grid spokes and percent labels, skipping the closing tick of a full turn", () => {
    const { container } = render(<Activity />);
    const ticks = container.querySelectorAll('[data-mark="ring-grid-tick"]');
    expect(ticks).toHaveLength(4);
    expect(
      Array.from(ticks).map((t) => t.querySelector("text")?.textContent),
    ).toEqual(["0%", "25%", "50%", "75%"]);
  });

  it("customises the grid on a partial arc", () => {
    const { container } = render(
      <RingChart data={DATA} endAngle={Math.PI * 1.5} size={320} startAngle={0}>
        <RingGrid
          labelColor="muted"
          showSpokes={false}
          stroke="comparison"
          tickFormat={(f) => `${f * 10}`}
          ticks={[0, 0.5, 1]}
        />
        <RingGrid showLabels={false} stroke="comparison" ticks={2} />
      </RingChart>,
    );
    const grids = container.querySelectorAll('[data-slot="chart-ring-grid"]');
    expect(grids[0].querySelectorAll("text")).toHaveLength(3);
    expect(grids[0].querySelector("line")).toBeNull();
    expect(grids[0].querySelectorAll("text")[2]).toHaveTextContent("10");
    expect(grids[1].querySelectorAll("line")).toHaveLength(3);
    expect(grids[1].querySelector("text")).toBeNull();
  });

  it("places labels by the start angle, coloured by ring or role", () => {
    const { container, rerender } = render(
      <RingChart data={DATA} size={320} startAngle={Math.PI / 2}>
        <RingLabels colorByRing format={(d, i) => `${i}:${d.label}`} />
      </RingChart>,
    );
    const labels = container.querySelectorAll('[data-mark="ring-label"]');
    expect(labels[0]).toHaveTextContent("0:Move");
    expect(labels[0]).toHaveAttribute("transform");
    expect(labels[2].getAttribute("fill")).toBe("var(--color-success)");
    rerender(
      <RingChart data={DATA} size={320}>
        <RingLabels color="comparison" fontSize={14} offset={2} />
      </RingChart>,
    );
    const plain = container.querySelectorAll('[data-mark="ring-label"]');
    expect(plain[0]).not.toHaveAttribute("transform");
    expect(plain[0]).toHaveAttribute("font-size", "14");
  });

  it("formats the centre and renders custom content", () => {
    const { container, rerender } = render(
      <RingChart data={DATA} hoveredIndex={0} size={320}>
        <RingCenter defaultLabel="All" formatValue={(v) => `${v} kcal`} />
      </RingChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-ring-center"]'),
    ).toHaveTextContent("450 kcal");
    rerender(
      <RingChart data={DATA} size={320}>
        <RingCenter defaultLabel="All">
          {({ label, value, isHovered }) => (
            <span>{`${label}|${value}|${isHovered}`}</span>
          )}
        </RingCenter>
      </RingChart>,
    );
    expect(screen.getByText("All|483|false")).toBeInTheDocument();
  });

  it("fits the centre value and marks how it fitted", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const size = Number.parseFloat(this.style.fontSize || "0");
        return {
          height: 20,
          width: size ? size * 0.6 * (this.textContent?.length ?? 0) : 80,
        } as DOMRect;
      },
    );
    const { container } = render(<Activity />);
    expect(
      container.querySelector('[data-slot="chart-center-stat-value"]'),
    ).toHaveAttribute("data-fit", "full");
  });

  it("dithers, fills and glows the progress arcs", () => {
    const { container } = render(
      <RingChart data={DATA} hoveredIndex={0} size={320}>
        <Ring dither index={0} showGlow />
        <Ring dither={{ kind: "radial" }} index={1} lineCap="butt" />
        <Ring fill="url(#mine)" index={2} />
        <Ring index={7} />
      </RingChart>,
    );
    const arcs = rings(container);
    expect(arcs).toHaveLength(3);
    expect(arcs[0].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(arcs[1].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(arcs[2].getAttribute("fill")).toBe("url(#mine)");
    expect(container.querySelector("path[filter]")).not.toBeNull();
  });

  it("draws nothing for an empty progress and an empty chart", () => {
    const { container } = render(
      <RingChart
        data={[{ label: "Zero", maxValue: 10, value: 0 }]}
        padding={4}
        size={200}
      >
        <Ring index={0} />
        <RingLabels />
      </RingChart>,
    );
    expect(rings(container)[0].getAttribute("d")).toBe("");
    const { container: empty } = render(
      <RingChart data={undefined as unknown as RingDatum[]} size={200}>
        <RingGrid />
        <RingCenter />
      </RingChart>,
    );
    expect(empty.querySelector('[data-slot="chart-ring-grid"]')).toBeNull();
    expect(empty.querySelector('[data-slot="chart-ring-center"]')).toBeNull();
  });

  it("is a static image when not interactive", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <Activity interactive={false} onHoverChange={onHoverChange} />,
    );
    expect(screen.getByRole("img", { name: "Chart" })).toBeInTheDocument();
    fireEvent.pointerEnter(
      container.querySelector('[data-slot="chart-ring"]') as Element,
    );
    expect(onHoverChange).not.toHaveBeenCalled();
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Activity status="loading" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading chart");
    rerender(<Activity status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Activity onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders at rest under reduced motion and reveals otherwise", async () => {
    const { container, unmount } = render(<Activity />);
    for (const arc of rings(container)) {
      expect(arc.dataset.drawnProgress).toBe(arc.dataset.progress);
    }
    unmount();
    setReducedMotion(false);
    const { container: animated } = render(<Activity animationDuration={40} />);
    const [first] = rings(animated);
    expect(Number(first.dataset.drawnProgress)).toBeLessThan(0.75);
    await waitFor(() =>
      expect(Number(first.dataset.drawnProgress)).toBeCloseTo(0.75),
    );
  });

  it("throws when a part is used outside the chart", () => {
    function Orphan() {
      useRing();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(
      "useRing must be used inside RingChart.",
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Activity />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
