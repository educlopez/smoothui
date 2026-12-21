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
  groupPieData,
  PieCenter,
  PieChart,
  type PieDatum,
  PieSlice,
  PieTicks,
  usePie,
} from "../index";

const DATA: PieDatum[] = [
  { label: "Direct", value: 400 },
  { label: "Search", value: 300 },
  { label: "Social", pattern: "dots", value: 200 },
  { color: "positive", label: "Email", value: 100 },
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

function slices(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<SVGPathElement>('[data-mark="pie-slice"]'),
  );
}

function Donut(props: Partial<React.ComponentProps<typeof PieChart>>) {
  return (
    <PieChart
      data={DATA}
      innerRadius={60}
      locale="en-US"
      size={300}
      summary="Traffic by channel"
      {...props}
    >
      {DATA.map((d, i) => (
        <PieSlice index={i} key={d.label} />
      ))}
      <PieCenter />
    </PieChart>
  );
}

describe("groupPieData", () => {
  it("keeps data that fits and groups the smallest slices into Other", () => {
    expect(groupPieData(DATA, 5)).toEqual(DATA);
    const grouped = groupPieData(
      [
        { label: "A", value: 10 },
        { label: "B", value: 1 },
        { label: "C", value: 30 },
        { label: "D", value: -5 },
        { label: "E", value: 2 },
      ],
      3,
      "Rest",
    );
    expect(grouped.map((d) => d.label)).toEqual(["A", "C", "Rest"]);
    expect(grouped.at(-1)).toEqual({
      color: "comparison",
      isOther: true,
      label: "Rest",
      value: 3,
    });
    expect(groupPieData(null as unknown as PieDatum[])).toEqual([]);
    expect(groupPieData(DATA, 1)).toHaveLength(2);
  });
});

describe("PieChart", () => {
  it("draws one slice per datum with angles that share the full turn", () => {
    const { container } = render(<Donut />);
    const paths = slices(container);
    expect(paths).toHaveLength(4);
    expect(Number(paths[0].dataset.startAngle)).toBe(0);
    expect(Number(paths[3].dataset.endAngle)).toBeCloseTo(2 * Math.PI);
    expect(Number(paths[0].dataset.endAngle)).toBeCloseTo(0.4 * 2 * Math.PI);
    for (const path of paths) {
      expect(path.getAttribute("d")).not.toBe("");
    }
    expect(paths[2].getAttribute("fill")).toMatch(/^url\(#/);
    expect(paths[2]).toHaveAttribute("stroke");
    expect(paths[3].getAttribute("fill")).toBe("var(--color-success)");
  });

  it("shows the total in the centre at rest and the slice on focus", () => {
    const { container } = render(<Donut />);
    const center = container.querySelector('[data-slot="chart-pie-center"]');
    expect(center).toHaveTextContent("Total");
    expect(center).toHaveTextContent("1,000");
    const plot = screen.getByRole("group", { name: "Chart" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(center).toHaveTextContent("Direct");
    expect(center).toHaveTextContent("400");
    expect(screen.getByRole("status")).toHaveTextContent("Direct: 400, 40%");
  });

  it("moves between slices from the keyboard and clears on Escape", () => {
    const onHoverChange = vi.fn();
    render(<Donut onHoverChange={onHoverChange} />);
    const plot = screen.getByRole("group");
    expect(plot).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(plot, { key: "End" });
    expect(onHoverChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole("status")).toHaveTextContent("Email: 100, 10%");
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(onHoverChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(plot, { key: "Home" });
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("status")).toHaveTextContent("");
    onHoverChange.mockClear();
    fireEvent.keyDown(plot, { key: "a" });
    expect(onHoverChange).not.toHaveBeenCalled();
  });

  it("activates a slice on pointer enter and clears it on leave", () => {
    const { container } = render(<Donut />);
    const groups = container.querySelectorAll('[data-slot="chart-pie-slice"]');
    fireEvent.pointerEnter(groups[1]);
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent("Search");
    fireEvent.pointerLeave(screen.getByRole("group"));
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent("Total");
  });

  it("follows a controlled hoveredIndex", () => {
    const { container, rerender } = render(<Donut hoveredIndex={2} />);
    const center = container.querySelector('[data-slot="chart-pie-center"]');
    expect(center).toHaveTextContent("Social");
    rerender(<Donut hoveredIndex={null} />);
    expect(center).toHaveTextContent("Total");
  });

  it("groups extra slices into a translated Other slice", () => {
    const many: PieDatum[] = [
      ...DATA,
      { label: "Ads", value: 20 },
      { label: "Referral", value: 10 },
    ];
    const { container, rerender } = render(
      <PieChart data={many} messages={{ other: "Otros" }} size={240}>
        {many.map((d, i) => (
          <PieSlice index={i} key={d.label} />
        ))}
      </PieChart>,
    );
    expect(slices(container)).toHaveLength(5);
    expect(
      container.querySelectorAll('[data-slot="chart-pie-slice"]')[4],
    ).toHaveAttribute("data-series", "Otros");
    rerender(
      <PieChart data={many} groupOther={false} size={240}>
        {many.map((d, i) => (
          <PieSlice index={i} key={d.label} />
        ))}
      </PieChart>,
    );
    expect(slices(container)).toHaveLength(6);
  });

  it("formats values with the locale and currency", () => {
    const { container } = render(
      <Donut
        locale="de-DE"
        valueFormat={{ currency: "EUR", style: "currency" }}
      />,
    );
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent(/1\.000,00\s€/u);
  });

  it("shows the active share as a percent in the centre", () => {
    const { container } = render(
      <PieChart data={DATA} hoveredIndex={1} innerRadius={60} size={300}>
        <PieCenter prefix="~" suffix="!" valueDisplay="percent" />
      </PieChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent("~30%!");
  });

  it("formats the centre with its own options and renders custom content", () => {
    const render1 = vi.fn(({ label, value, isHovered }) => (
      <span>{`${label}=${value}:${isHovered}`}</span>
    ));
    const { container } = render(
      <PieChart data={DATA} hoveredIndex={0} innerRadius={60} size={300}>
        <PieCenter
          defaultLabel="All"
          valueFormat={{ maximumFractionDigits: 1, style: "number" }}
        />
      </PieChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent("400");
    render(
      <PieChart data={DATA} innerRadius={60} size={300}>
        <PieCenter defaultLabel="All">{render1}</PieCenter>
      </PieChart>,
    );
    expect(screen.getByText("All=1000:false")).toBeInTheDocument();
  });

  it("draws no centre on a full pie", () => {
    const { container } = render(
      <PieChart data={DATA} size={300}>
        <PieCenter />
      </PieChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toBeNull();
  });

  it("fits the centre value: full when it fits, compact or truncated when not", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(80);
    const wide = { current: 0 };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const size = Number.parseFloat(this.style.fontSize || "0");
        const width = size
          ? size * 0.6 * (this.textContent?.length ?? 0) * wide.current
          : 80;
        return { height: 20, width } as DOMRect;
      },
    );
    wide.current = 1;
    const { container, rerender } = render(
      <PieChart data={DATA} innerRadius={60} size={300}>
        <PieCenter />
      </PieChart>,
    );
    const value = () =>
      container.querySelector('[data-slot="chart-center-stat-value"]');
    expect(value()).toHaveAttribute("data-fit", "full");
    wide.current = 40;
    rerender(
      <PieChart
        data={[{ label: "Big", value: 123_456_789 }]}
        innerRadius={60}
        size={300}
      >
        <PieCenter />
      </PieChart>,
    );
    expect(["compact", "truncated"]).toContain(
      value()?.getAttribute("data-fit"),
    );
    expect(value()).toHaveAttribute("title");
  });

  it("dithers, patterns, fills, glows and grows slices", () => {
    const { container } = render(
      <PieChart data={DATA} hoveredIndex={0} innerRadius={40} size={300}>
        <PieSlice dither hoverEffect="grow" index={0} showGlow />
        <PieSlice dither={{ kind: "angular", tint: 0 }} index={1} />
        <PieSlice fill="url(#custom)" index={2} />
        <PieSlice hoverEffect="none" index={3} pattern="grid" />
        <PieSlice index={9} />
      </PieChart>,
    );
    const paths = slices(container);
    expect(paths).toHaveLength(4);
    expect(paths[0].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(paths[1].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(paths[2].getAttribute("fill")).toBe("url(#custom)");
    expect(paths[3].getAttribute("fill")).toMatch(/-pattern\)$/);
    expect(
      container.querySelectorAll('[data-slot="polar-dither-pattern"]'),
    ).toHaveLength(2);
    expect(container.querySelector("filter feGaussianBlur")).not.toBeNull();
    expect(container.querySelector("path[filter]")).not.toBeNull();
  });

  it("draws the pie as ticks, extending the active slice or tick", () => {
    const { container, rerender } = render(
      <PieChart data={DATA} hoveredIndex={1} size={300}>
        <PieTicks count={40} />
      </PieChart>,
    );
    const ticks = container.querySelectorAll('[data-mark="pie-tick"]');
    // 40 slots minus one gap per slice.
    expect(ticks).toHaveLength(36);
    const perSlice = [0, 1, 2, 3].map(
      (i) => container.querySelectorAll(`[data-slice="${i}"]`).length,
    );
    expect(perSlice).toEqual([14, 11, 7, 4]);
    rerender(
      <PieChart data={DATA} size={300}>
        <PieTicks count={40} hoverEffect="tick" lineCap="butt" />
      </PieChart>,
    );
    const [, , , , , tick] = container.querySelectorAll(
      '[data-mark="pie-tick"]',
    );
    fireEvent.pointerEnter(tick);
    expect(Number(tick.getAttribute("stroke-width"))).toBeCloseTo(4);
    fireEvent.pointerLeave(
      container.querySelector('[data-slot="chart-pie-ticks"]') as Element,
    );
    expect(Number(tick.getAttribute("stroke-width"))).toBeCloseTo(2.5);
  });

  it("draws no ticks for an all-zero pie", () => {
    const { container } = render(
      <PieChart data={[{ label: "None", value: 0 }]} size={300}>
        <PieTicks />
      </PieChart>,
    );
    expect(container.querySelectorAll('[data-mark="pie-tick"]')).toHaveLength(
      0,
    );
  });

  it("is a static image without exploration when not interactive", () => {
    const { container } = render(<Donut interactive={false} />);
    expect(screen.getByRole("img", { name: "Chart" })).toBeInTheDocument();
    fireEvent.pointerEnter(
      container.querySelectorAll('[data-slot="chart-pie-slice"]')[0],
    );
    expect(
      container.querySelector('[data-slot="chart-pie-center"]'),
    ).toHaveTextContent("Total");
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <Donut loadingLabel="Loading traffic" status="loading" />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading traffic");
    rerender(<Donut status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Donut onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders at rest under reduced motion", () => {
    const { container } = render(<Donut />);
    for (const path of slices(container)) {
      expect(path.dataset.drawnEndAngle).toBe(path.dataset.endAngle);
    }
  });

  it("sweeps the slices in, then settles at the final angles", async () => {
    setReducedMotion(false);
    const { container } = render(<Donut animationDuration={40} />);
    const [, , , last] = slices(container);
    expect(Number(last.dataset.drawnEndAngle)).toBeLessThan(
      Number(last.dataset.endAngle),
    );
    await waitFor(() =>
      expect(Number(last.dataset.drawnEndAngle)).toBeCloseTo(2 * Math.PI),
    );
  });

  it("handles reversed sweeps and missing data", () => {
    const { container } = render(
      <PieChart
        animate={false}
        data={undefined as unknown as PieDatum[]}
        endAngle={0}
        size={200}
        startAngle={Math.PI}
      >
        <PieSlice index={0} />
      </PieChart>,
    );
    expect(slices(container)).toHaveLength(0);
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex");
    const { container: reversed } = render(
      <PieChart data={DATA} endAngle={0} size={200} startAngle={Math.PI}>
        <PieSlice index={0} />
      </PieChart>,
    );
    expect(Number(slices(reversed)[0].dataset.startAngle)).toBe(Math.PI);
  });

  it("throws when a part is used outside the chart", () => {
    function Orphan() {
      usePie();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(
      "usePie must be used inside PieChart.",
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Donut />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});
