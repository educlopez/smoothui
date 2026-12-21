import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen, waitFor } from "../../../test-utils/render";
import {
  buildArcs,
  SunburstBreadcrumb,
  SunburstCenter,
  SunburstChart,
  SunburstHint,
  SunburstLabels,
  type SunburstNode,
  SunburstSegment,
  useSunburst,
  useSunburstBreadcrumbItems,
} from "../index";

const TREE: SunburstNode = {
  children: [
    {
      children: [
        { name: "Web", value: 300 },
        { name: "Mobile", value: 200 },
      ],
      name: "Product",
    },
    {
      children: [
        { name: "Ads", pattern: "dots", value: 150 },
        { name: "Events", value: 50 },
      ],
      color: "positive",
      name: "Marketing",
    },
    { name: "Ops", value: 300 },
  ],
  name: "Budget",
};

// Arcs in breadth-first order: 0 Product, 1 Marketing, 2 Ops, 3 Web, 4 Mobile, 5 Ads, 6 Events.
const ARC_COUNT = 7;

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

function Budget(props: Partial<React.ComponentProps<typeof SunburstChart>>) {
  return (
    <SunburstChart
      data={TREE}
      locale="en-US"
      size={400}
      summary="Budget by area and team"
      {...props}
    >
      <SunburstBreadcrumb />
      {Array.from({ length: ARC_COUNT }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional; the index is their identity.
        <SunburstSegment index={i} key={i} />
      ))}
      <SunburstLabels />
      <SunburstCenter />
      <SunburstHint />
    </SunburstChart>
  );
}

const segments = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      '[data-mark="sunburst-segment"]',
    ),
  );

const visibleIds = (container: HTMLElement) =>
  segments(container)
    .filter((s) => s.dataset.visible === "true")
    .map((s) => s.dataset.id);

describe("buildArcs", () => {
  it("lays the tree out in data order with path ids, branches and inherited roles", () => {
    const { arcs, focusById, maxDepth, rootId } = buildArcs(TREE);
    expect(rootId).toBe("Budget");
    expect(maxDepth).toBe(2);
    expect(arcs.map((a) => a.id)).toEqual([
      "Budget/Product",
      "Budget/Marketing",
      "Budget/Ops",
      "Budget/Product/Web",
      "Budget/Product/Mobile",
      "Budget/Marketing/Ads",
      "Budget/Marketing/Events",
    ]);
    expect(focusById.Budget.value).toBe(1000);
    expect(arcs[0].value).toBe(500);
    expect(arcs[0].x1).toBeCloseTo(0.5);
    expect(arcs[5].color).toBe("positive");
    expect(arcs[5].branchIndex).toBe(1);
    expect(arcs[5].ancestorIds).toEqual(["Budget", "Budget/Marketing"]);
    expect(arcs[5].pattern).toBe("dots");
    expect(arcs[2].hasChildren).toBe(false);
  });

  it("suffixes repeated sibling names, ignores bad values and survives bad input", () => {
    const { arcs } = buildArcs({
      children: [
        { name: "A", value: 2 },
        { name: "A", value: -4 },
        { children: [], name: "B", value: Number.NaN },
      ],
      name: "",
    });
    expect(arcs.map((a) => a.id)).toEqual(["root/A", "root/A~2", "root/B"]);
    expect(arcs[1].value).toBe(0);
    const empty = buildArcs(undefined as unknown as SunburstNode);
    expect(empty.arcs).toEqual([]);
    expect(empty.rootId).toBe("root");
  });
});

describe("SunburstChart", () => {
  it("draws every segment, names the ones that fit and shows the root in the hub", () => {
    const { container } = render(<Budget />);
    expect(segments(container)).toHaveLength(ARC_COUNT);
    expect(visibleIds(container)).toHaveLength(ARC_COUNT);
    for (const s of segments(container)) {
      expect(s.getAttribute("d")).not.toBe("");
    }
    const labels = Array.from(
      container.querySelectorAll('[data-mark="sunburst-label"]'),
    ).map((t) => t.textContent);
    expect(labels).toContain("Product");
    expect(labels).toContain("Ops");
    const hub = container.querySelector('[data-slot="chart-sunburst-center"]');
    expect(hub).toHaveTextContent("Budget");
    expect(hub).toHaveTextContent("1,000");
    expect(
      screen.getByRole("navigation", { name: "Hierarchy" }),
    ).toHaveTextContent("Budget");
    expect(
      container.querySelector('[data-slot="chart-sunburst-hint"]'),
    ).toHaveTextContent("Select a segment to zoom in.");
    expect(segments(container)[5].getAttribute("fill")).toMatch(/-pattern\)$/);
  });

  it("zooms into a clicked branch and back out through the breadcrumb", () => {
    const onFocusChange = vi.fn();
    const { container } = render(<Budget onFocusChange={onFocusChange} />);
    const groups = container.querySelectorAll(
      '[data-slot="chart-sunburst-segment"]',
    );
    fireEvent.click(groups[2]);
    expect(onFocusChange).not.toHaveBeenCalled();
    fireEvent.click(groups[0]);
    expect(onFocusChange).toHaveBeenLastCalledWith("Budget/Product");
    expect(visibleIds(container)).toEqual([
      "Budget/Product/Web",
      "Budget/Product/Mobile",
    ]);
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveTextContent("Budget");
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent(
      "Product",
    );
    expect(
      container.querySelector('[data-slot="chart-sunburst-hint"]'),
    ).toHaveTextContent("Select the centre or press Escape to zoom out.");
    fireEvent.click(screen.getByRole("button", { name: "Budget" }));
    expect(onFocusChange).toHaveBeenLastCalledWith("Budget");
    expect(visibleIds(container)).toHaveLength(ARC_COUNT);
  });

  it("zooms out from the hub button", () => {
    const { container } = render(<Budget />);
    fireEvent.click(
      container.querySelectorAll('[data-slot="chart-sunburst-segment"]')[1],
    );
    const hub = screen.getByRole("button", { name: "Zoom out to Budget" });
    expect(hub).toHaveTextContent("Marketing");
    expect(hub).toHaveTextContent("200");
    fireEvent.click(hub);
    expect(
      screen.queryByRole("button", { name: /Zoom out/ }),
    ).not.toBeInTheDocument();
  });

  it("walks the tree from the keyboard and announces the path", () => {
    render(<Budget />);
    const plot = screen.getByRole("group");
    const status = screen.getByRole("status");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(status).toHaveTextContent("Product: 500, 50%");
    fireEvent.keyDown(plot, { key: "ArrowLeft" });
    expect(status).toHaveTextContent("Ops: 300, 30%");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(status).toHaveTextContent("Product:");
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(status).toHaveTextContent("Product / Web: 300, 30%");
    fireEvent.keyDown(plot, { key: "End" });
    expect(status).toHaveTextContent("Product / Mobile: 200, 20%");
    fireEvent.keyDown(plot, { key: "Home" });
    expect(status).toHaveTextContent("Product / Web:");
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(status).toHaveTextContent("Product / Web:");
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(status).toHaveTextContent("Product: 500");
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(status).toHaveTextContent("Product: 500");
    fireEvent.keyDown(plot, { key: "Enter" });
    expect(status).toHaveTextContent("Web: 300, 60%");
    expect(screen.getByRole("navigation")).toHaveTextContent("Product");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(status).toHaveTextContent("Product: 500, 50%");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(status).toHaveTextContent("");
  });

  it("does nothing on Enter for a leaf and zooms out with Escape when nothing is active", () => {
    const onFocusChange = vi.fn();
    render(<Budget onFocusChange={onFocusChange} />);
    const plot = screen.getByRole("group");
    fireEvent.keyDown(plot, { key: "End" });
    fireEvent.keyDown(plot, { key: " " });
    expect(onFocusChange).not.toHaveBeenCalled();
    fireEvent.keyDown(plot, { key: "ArrowLeft" });
    fireEvent.keyDown(plot, { key: " " });
    expect(onFocusChange).toHaveBeenLastCalledWith("Budget/Marketing");
    fireEvent.pointerLeave(plot);
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(onFocusChange).toHaveBeenLastCalledWith("Budget");
    fireEvent.keyDown(plot, { key: "x" });
    expect(onFocusChange).toHaveBeenCalledTimes(2);
  });

  it("highlights the hovered path and describes it in the hint", () => {
    const { container } = render(<Budget />);
    const groups = container.querySelectorAll(
      '[data-slot="chart-sunburst-segment"]',
    );
    fireEvent.pointerEnter(groups[5]);
    expect(
      container.querySelector('[data-slot="chart-sunburst-hint"]'),
    ).toHaveTextContent("Marketing / Ads · 150");
    fireEvent.pointerLeave(screen.getByRole("group"));
    expect(
      container.querySelector('[data-slot="chart-sunburst-hint"]'),
    ).toHaveTextContent("Select a segment to zoom in.");
  });

  it("follows controlled focus and hover", () => {
    const { container, rerender } = render(
      <Budget focusId="Budget/Marketing" hoveredIndex={5} />,
    );
    expect(visibleIds(container)).toEqual([
      "Budget/Marketing/Ads",
      "Budget/Marketing/Events",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("Ads: 150, 75%");
    rerender(<Budget focusId="nowhere" hoveredIndex={null} />);
    expect(visibleIds(container)).toHaveLength(ARC_COUNT);
  });

  it("dithers, fills, patterns, plates and outlines", () => {
    const { container } = render(
      <SunburstChart data={TREE} size={400}>
        <SunburstSegment dither index={0} />
        <SunburstSegment dither={{ kind: "angular" }} index={3} />
        <SunburstSegment fill="url(#own)" fillOpacity={0.5} index={6} />
        <SunburstSegment color="muted" index={1} pattern="grid" />
        <SunburstSegment index={42} />
        <SunburstLabels plate strokeWidth={2} stroke="muted" />
        <SunburstLabels fill="foreground" fontSize={30} />
      </SunburstChart>,
    );
    const paths = segments(container);
    expect(paths).toHaveLength(4);
    expect(paths[0].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(paths[1].getAttribute("fill")).toMatch(/-dither\)$/);
    expect(paths[2].getAttribute("fill")).toBe("url(#own)");
    expect(paths[3].getAttribute("fill")).toMatch(/-pattern\)$/);
    expect(
      container.querySelectorAll('[data-mark="sunburst-label-plate"]').length,
    ).toBeGreaterThan(0);
    const label = container.querySelector('[data-mark="sunburst-label"]');
    expect(label).toHaveAttribute("stroke-width", "2");
    const layers = container.querySelectorAll(
      '[data-slot="chart-sunburst-labels"]',
    );
    // At 30px only short names fit.
    expect(layers[1].querySelectorAll("text").length).toBeLessThan(
      layers[0].querySelectorAll("text").length,
    );
  });

  it("renders custom breadcrumb and hint content", () => {
    function Trail() {
      const { items, zoomTo } = useSunburstBreadcrumbItems();
      return (
        <button onClick={() => zoomTo("Budget/Ops")} type="button">
          {items.map((i) => i.label).join(">")}
        </button>
      );
    }
    const { container } = render(
      <SunburstChart data={TREE} focusId="Budget/Product" size={400}>
        <SunburstBreadcrumb aria-label="Path">
          <Trail />
        </SunburstBreadcrumb>
        <SunburstHint>
          {({ focus, hintText }) => `${focus.name}: ${hintText}`}
        </SunburstHint>
        <SunburstHint className="x">Static hint</SunburstHint>
      </SunburstChart>,
    );
    expect(screen.getByRole("navigation", { name: "Path" })).toHaveTextContent(
      "Budget>Product",
    );
    fireEvent.click(screen.getByRole("button", { name: "Budget>Product" }));
    const hints = container.querySelectorAll(
      '[data-slot="chart-sunburst-hint"]',
    );
    expect(hints[0]).toHaveTextContent(
      "Product: Select the centre or press Escape to zoom out.",
    );
    expect(hints[1]).toHaveTextContent("Static hint");
  });

  it("keeps the hub static when not interactive", () => {
    const onFocusChange = vi.fn();
    const { container } = render(
      <Budget
        focusId="Budget/Product"
        interactive={false}
        onFocusChange={onFocusChange}
      />,
    );
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Zoom out/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      container.querySelectorAll('[data-slot="chart-sunburst-segment"]')[1],
    );
    expect(onFocusChange).not.toHaveBeenCalled();
  });

  it("draws no hub without room and no segments for an empty tree", () => {
    const { container } = render(
      <SunburstChart data={{ name: "Empty" }} padding={500} size={300}>
        <SunburstCenter />
      </SunburstChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-sunburst-center"]'),
    ).toBeNull();
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex");
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Budget status="loading" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading chart");
    expect(screen.queryByRole("navigation")).toBeNull();
    rerender(<Budget status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Budget onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("translates its strings", () => {
    render(
      <Budget
        focusId="Budget/Product"
        messages={{
          sunburstBreadcrumb: "Jerarquía",
          sunburstZoomOut: (parent) => `Volver a ${parent}`,
        }}
      />,
    );
    expect(
      screen.getByRole("navigation", { name: "Jerarquía" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Volver a Budget" }),
    ).toBeInTheDocument();
  });

  it("renders at rest under reduced motion and reveals ring by ring otherwise", async () => {
    const { container, unmount } = render(<Budget />);
    expect(Number(segments(container)[2].dataset.drawnEndAngle)).toBeCloseTo(
      2 * Math.PI,
    );
    unmount();
    setReducedMotion(false);
    const { container: animated } = render(
      <Budget animationDuration={40} enterStaggerScale={0} />,
    );
    const [, , last] = segments(animated);
    expect(Number(last.dataset.drawnEndAngle)).toBeLessThan(2 * Math.PI);
    await waitFor(() =>
      expect(Number(last.dataset.drawnEndAngle)).toBeCloseTo(2 * Math.PI),
    );
  });

  it("throws when a part is used outside the chart", () => {
    function Orphan() {
      useSunburst();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(/SunburstChart/);
  });

  it("has no accessibility violations, zoomed in or out", async () => {
    const { container, rerender } = render(<Budget />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<Budget focusId="Budget/Product" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
