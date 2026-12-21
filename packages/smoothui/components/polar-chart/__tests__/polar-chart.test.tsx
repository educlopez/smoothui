import type * as React from "react";
import { Fragment } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import {
  arcBoundingBox,
  cartesianToAngle,
  createRadialScale,
  DEG,
  domainTicks,
  formatShare,
  hasPolarChild,
  hoverTransition,
  linearDitherTile,
  nextPolarIndex,
  niceDomain,
  normalizeAngleFrom,
  PolarDitherPattern,
  PolarFrame,
  type PolarMessagesInput,
  polarChartMessages,
  polarDitherLit,
  polarDitherTile,
  polarPoint,
  polarTextAnchor,
  polarToCartesian,
  radialArcPath,
  radialChartMessages,
  radialNumberAt,
  radialStrokePath,
  radialWedgePath,
  resolvePolarDither,
  useActiveIndex,
  usePolarFrame,
  useRadialMessages,
  withPolarLayer,
  withPolarMessages,
} from "../index";

const MOTION = {
  hover: { duration: 0.2, ease: [0, 0, 0.58, 1] as const },
  reduced: false,
};

describe("polar geometry", () => {
  it("places points clockwise from 12 o'clock and rounds to thousandths", () => {
    expect(polarPoint(0, 10)).toEqual({ x: 0, y: -10 });
    expect(polarPoint(Math.PI / 2, 10)).toEqual({ x: 10, y: 0 });
    expect(polarPoint(Math.PI, 10)).toEqual({ x: 0, y: 10 });
    expect(polarToCartesian(90, 5)).toEqual({ x: 5, y: 0 });
    expect(polarToCartesian(180, 5)).toEqual({ x: 0, y: 5 });
  });

  it("reads angles back from coordinates", () => {
    expect(cartesianToAngle(0, -1)).toBeCloseTo(0);
    expect(cartesianToAngle(1, 0)).toBeCloseTo(90);
    expect(cartesianToAngle(-1, 0)).toBeCloseTo(270);
    expect(DEG).toBeCloseTo(Math.PI / 180);
  });

  it("normalises an angle into the turn that starts at a given angle", () => {
    expect(normalizeAngleFrom(-30, 0)).toBe(330);
    expect(normalizeAngleFrom(400, 0)).toBe(40);
    expect(normalizeAngleFrom(100, 90)).toBe(100);
  });

  it("anchors labels by side of the circle", () => {
    expect(polarTextAnchor(0.9)).toBe("start");
    expect(polarTextAnchor(-0.9)).toBe("end");
    expect(polarTextAnchor(0.1)).toBe("middle");
    expect(polarTextAnchor(0.25, 0.2)).toBe("start");
  });

  it("reads finite numbers from a datum and rejects the rest", () => {
    expect(radialNumberAt(undefined, "v")).toBeNull();
    expect(radialNumberAt({ v: null }, "v")).toBeNull();
    expect(radialNumberAt({ v: "" }, "v")).toBeNull();
    expect(radialNumberAt({ v: "abc" }, "v")).toBeNull();
    expect(radialNumberAt({ v: "12.5" }, "v")).toBe(12.5);
    expect(radialNumberAt({ v: 3 }, "v")).toBe(3);
  });

  it("bounds an arc of the unit circle, cardinal points included", () => {
    expect(arcBoundingBox(0, 360)).toEqual({
      maxX: 1,
      maxY: 1,
      minX: -1,
      minY: -1,
    });
    const quarter = arcBoundingBox(0, 90);
    expect(quarter.minX).toBe(0);
    expect(quarter.maxX).toBe(1);
    expect(quarter.minY).toBe(-1);
    expect(quarter.maxY).toBe(0);
    const half = arcBoundingBox(270, 90);
    expect(half.maxY).toBe(1);
  });

  it("draws arcs, wedges, rings and strokes", () => {
    expect(radialArcPath(0, 10, 0, 0)).toBe("");
    expect(radialArcPath(10, 5, 0, 90)).toBe("");
    expect(radialArcPath(0, 10, 0, 90)).toMatch(/^M0,0L/);
    expect(radialArcPath(5, 10, 0, 270)).toContain("A10,10 0 1 1");
    expect(radialArcPath(5, 10, 90, 0)).toContain(" 0 0 0 ");
    const ring = radialArcPath(5, 10, 0, 360);
    expect(ring.match(/Z/g)).toHaveLength(2);
    expect(radialArcPath(0, 10, 0, 360).match(/Z/g)).toHaveLength(1);
    expect(radialWedgePath(10, 0, 45)).toMatch(/^M0,0L/);
    expect(radialStrokePath(0, 0, 90)).toBe("");
    expect(radialStrokePath(10, 0, 0)).toBe("");
    expect(radialStrokePath(10, 0, 360)).toContain("A10,10 0 1 1");
    expect(radialStrokePath(10, 0, 200)).toContain(" 0 1 1 ");
    expect(radialStrokePath(10, 90, 0)).toContain(" 0 0 0 ");
  });

  it("scales values by area and rounds domains outward", () => {
    const scale = createRadialScale({
      innerRadius: 10,
      maxValue: 100,
      outerRadius: 110,
    });
    expect(scale(0)).toBe(10);
    expect(scale(100)).toBe(110);
    expect(scale(500)).toBe(110);
    const flat = createRadialScale({
      innerRadius: 0,
      maxValue: 5,
      minValue: 5,
      outerRadius: 50,
    });
    expect(flat(6)).toBe(50);
    expect(niceDomain(0, 97)).toEqual([0, 100]);
    expect(niceDomain(0, 97, false)).toEqual([0, 97]);
    expect(niceDomain(Number.NaN, Number.NaN, false)).toEqual([0, 1]);
    expect(niceDomain(5, 2, false)).toEqual([5, 6]);
    expect(domainTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
  });
});

describe("polar helpers", () => {
  it("formats a share of a total as a locale percentage", () => {
    expect(formatShare(25, 100, "en-US")).toBe("25%");
    expect(formatShare(1, 3, "en-US")).toBe("33.3%");
    expect(formatShare(5, 0, "en-US")).toBe("0%");
    expect(formatShare(50, 100, "de-DE")).toMatch(/^50\s%$/u);
  });

  it("maps vertical arrows to their horizontal twins around the circle", () => {
    expect(nextPolarIndex("ArrowDown", null, 3)).toBe(
      nextPolarIndex("ArrowRight", null, 3),
    );
    expect(nextPolarIndex("ArrowUp", 1, 3)).toBe(
      nextPolarIndex("ArrowLeft", 1, 3),
    );
    expect(nextPolarIndex("End", null, 4)).toBe(3);
    expect(nextPolarIndex("Escape", 2, 4)).toBeNull();
    expect(nextPolarIndex("a", 2, 4)).toBeUndefined();
  });

  it("makes hover instant under reduced motion", () => {
    expect(hoverTransition(MOTION as never)).toEqual(MOTION.hover);
    expect(hoverTransition(MOTION as never, true)).toEqual({ duration: 0 });
    expect(hoverTransition({ ...MOTION, reduced: true } as never)).toEqual({
      duration: 0,
    });
  });

  it("finds a child of a given type through fragments", () => {
    const Marker = () => null;
    const Other = () => null;
    // A fragment nested in the children, the way a consumer's wrapper hands parts through.
    const children = [
      <Other key="other" />,
      <Fragment key="group">
        <Other />
        <Marker />
      </Fragment>,
    ];
    expect(hasPolarChild(children, Marker)).toBe(true);
    expect(hasPolarChild(<Other />, Marker)).toBe(false);
  });

  it("ships English strings for every polar and radial message", () => {
    expect(polarChartMessages.sunburstZoomOut("Root")).toBe("Zoom out to Root");
    expect(polarChartMessages.total).toBe("Total");
    expect(radialChartMessages.gauge).toBe("Gauge");
  });
});

describe("polar dither", () => {
  it("resolves the dither prop with mark defaults", () => {
    expect(resolvePolarDither(undefined)).toBeNull();
    expect(resolvePolarDither(false)).toBeNull();
    expect(resolvePolarDither(true)).toEqual({
      cell: 3,
      color: undefined,
      from: 1,
      gamma: 1,
      gap: 0,
      kind: "radial",
      matrix: 8,
      tint: 0.1,
      to: 0.15,
    });
    const angular = resolvePolarDither({ kind: "angular" });
    expect(angular?.from).toBe(0.15);
    expect(angular?.to).toBe(1);
    const custom = resolvePolarDither(
      { cell: 5, color: "positive", gamma: 2, gap: 1, matrix: 4, tint: 0 },
      { from: 0.2, kind: "angular", to: 0.9 },
    );
    expect(custom).toMatchObject({
      cell: 5,
      color: "positive",
      from: 0.2,
      gamma: 2,
      gap: 1,
      kind: "angular",
      matrix: 4,
      tint: 0,
      to: 0.9,
    });
  });

  it("lights cells by the ramp against the Bayer threshold", () => {
    const solid = resolvePolarDither({ from: 1, to: 1 });
    const empty = resolvePolarDither({ from: 0, to: 0 });
    if (!(solid && empty)) {
      throw new Error("expected dither options");
    }
    expect(polarDitherLit(solid, 0.5, 3, -2)).toBe(true);
    expect(polarDitherLit(empty, 0.5, 3, 7)).toBe(false);
    const ramp = resolvePolarDither({ from: 0, matrix: 4, to: 1 });
    if (!ramp) {
      throw new Error("expected dither options");
    }
    let litAtStart = 0;
    let litAtEnd = 0;
    for (let col = 0; col < 4; col += 1) {
      for (let row = 0; row < 4; row += 1) {
        litAtStart += polarDitherLit(ramp, 0.05, col, row) ? 1 : 0;
        litAtEnd += polarDitherLit(ramp, 1, col, row) ? 1 : 0;
      }
    }
    expect(litAtEnd).toBeGreaterThan(litAtStart);
  });

  it("builds a snapped tile over the arc and caches it", () => {
    const options = resolvePolarDither(true);
    if (!options) {
      throw new Error("expected dither options");
    }
    const arc = {
      endAngle: Math.PI / 2,
      innerRadius: 20,
      outerRadius: 60,
      startAngle: 0,
    };
    const tile = polarDitherTile(options, arc);
    const tileSize = options.cell * options.matrix;
    expect(Math.abs(tile.x % tileSize)).toBe(0);
    expect(Math.abs(tile.y % tileSize)).toBe(0);
    expect(tile.width).toBeGreaterThan(60);
    expect(tile.cells).toBeGreaterThan(0);
    expect(tile.d.length).toBeGreaterThan(0);
    expect(polarDitherTile(options, arc)).toBe(tile);
  });

  it("ramps an angular tile along a partial arc", () => {
    const options = resolvePolarDither({ kind: "angular" });
    if (!options) {
      throw new Error("expected dither options");
    }
    const tile = polarDitherTile(options, {
      endAngle: Math.PI,
      innerRadius: 0,
      outerRadius: 40,
      startAngle: Math.PI / 4,
    });
    expect(tile.cells).toBeGreaterThan(0);
  });

  it("evicts the oldest tile once the cache is full", () => {
    const options = resolvePolarDither({ cell: 2 });
    if (!options) {
      throw new Error("expected dither options");
    }
    const first = polarDitherTile(options, {
      endAngle: 1,
      innerRadius: 0,
      outerRadius: 4,
      startAngle: 0,
    });
    for (let i = 0; i < 60; i += 1) {
      polarDitherTile(options, {
        endAngle: 1,
        innerRadius: 0,
        outerRadius: 5 + i,
        startAngle: 0,
      });
    }
    const again = polarDitherTile(options, {
      endAngle: 1,
      innerRadius: 0,
      outerRadius: 4,
      startAngle: 0,
    });
    expect(again).not.toBe(first);
    expect(again).toEqual(first);
  });

  it("ramps a linear tile left to right", () => {
    const options = resolvePolarDither({ from: 0, to: 1 });
    if (!options) {
      throw new Error("expected dither options");
    }
    const tile = linearDitherTile(options, {
      height: 0,
      width: 0,
      x: 4,
      y: 2,
    });
    expect(tile).toMatchObject({ height: 1, width: 1, x: 4, y: 2 });
    const wide = linearDitherTile(options, {
      height: 12,
      width: 120,
      x: 0,
      y: 0,
    });
    expect(wide.cells).toBeGreaterThan(0);
  });

  it("renders a pattern with a tint and the lit cells", () => {
    const options = resolvePolarDither({ color: "positive" });
    const flat = resolvePolarDither({ tint: 0 });
    if (!(options && flat)) {
      throw new Error("expected dither options");
    }
    const { container } = render(
      <svg aria-hidden="true">
        <defs>
          <PolarDitherPattern
            arc={{
              endAngle: Math.PI,
              innerRadius: 10,
              outerRadius: 50,
              startAngle: 0,
            }}
            id="arc"
            options={options}
          />
          <PolarDitherPattern
            id="rect"
            options={flat}
            rect={{ height: 10, width: 80, x: 0, y: 0 }}
          />
          <PolarDitherPattern id="empty" index={2} options={flat} />
        </defs>
      </svg>,
    );
    const patterns = container.querySelectorAll(
      '[data-slot="polar-dither-pattern"]',
    );
    expect(patterns).toHaveLength(3);
    const arc = container.querySelector("#arc");
    expect(arc?.querySelector("rect")).not.toBeNull();
    expect(arc?.querySelector("path")?.getAttribute("fill")).toBe(
      "var(--color-success)",
    );
    expect(Number(arc?.getAttribute("data-cells"))).toBeGreaterThan(0);
    expect(container.querySelector("#rect rect")).toBeNull();
    expect(container.querySelector("#rect")?.getAttribute("width")).toBe("80");
  });
});

const Overlay = withPolarLayer(
  () => <span data-testid="overlay">centre</span>,
  "overlay",
);
const Before = withPolarLayer(
  () => <p data-testid="before">above</p>,
  "before",
);
const After = withPolarLayer(() => <p data-testid="after">below</p>, "after");

interface TestRootProps {
  announcement?: string;
  children?: React.ReactNode;
  height?: number;
  interactive?: boolean;
  messages?: PolarMessagesInput;
  onKeyDown?: () => void;
  onPointerLeave?: () => void;
  onRetry?: () => void;
  size?: number;
  status?: "ready" | "loading" | "empty" | "error";
  summary?: string;
}

function TestRootImpl({
  announcement = "",
  children,
  height,
  interactive = true,
  onKeyDown,
  onPointerLeave,
  onRetry,
  size,
  status = "ready",
  summary,
}: TestRootProps) {
  const frame = usePolarFrame("test-chart", { height, locale: "en-US", size });
  const radial = useRadialMessages();
  return (
    <PolarFrame
      announcement={announcement}
      focusable
      frame={frame}
      hint={`${frame.messages.sliceKeyboardHint} ${radial.gauge}`}
      interactive={interactive}
      loadingLabel="Loading test"
      name="test-chart"
      onKeyDown={onKeyDown}
      onPointerLeave={onPointerLeave}
      onRetry={onRetry}
      status={status}
      summary={summary}
    >
      {children}
    </PolarFrame>
  );
}

const TestRoot = withPolarMessages(TestRootImpl);

describe("PolarFrame", () => {
  it("sorts children into the SVG, the overlay and above and below the plot", () => {
    const { container } = render(
      <TestRoot size={200} summary="Test summary">
        <circle data-testid="svg-child" r={4} />
        <Overlay />
        <Before />
        <After />
      </TestRoot>,
    );
    const root = container.querySelector('[data-slot="chart"]');
    expect(root).toHaveAttribute("data-chart", "test-chart");
    expect(root).toHaveAttribute("data-status", "ready");
    expect(container.querySelector("svg g circle")).not.toBeNull();
    expect(
      container.querySelector('[data-slot="chart-overlay"]'),
    ).toContainElement(screen.getByTestId("overlay"));
    const plot = screen.getByRole("group");
    expect(
      // biome-ignore lint/suspicious/noBitwiseOperators: compareDocumentPosition returns a bitmask.
      screen.getByTestId("before").compareDocumentPosition(plot) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByTestId("after")).toBeInTheDocument();
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "200");
    expect(svg).toHaveAttribute("height", "200");
    expect(plot).toHaveAttribute("tabindex", "0");
    expect(plot.getAttribute("aria-describedby")?.split(" ")).toHaveLength(2);
  });

  it("forwards keys and pointer leave only while interactive", () => {
    const onKeyDown = vi.fn();
    const onPointerLeave = vi.fn();
    const { rerender } = render(
      <TestRoot onKeyDown={onKeyDown} onPointerLeave={onPointerLeave}>
        <circle r={2} />
      </TestRoot>,
    );
    const plot = screen.getByRole("group");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.pointerLeave(plot);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onPointerLeave).toHaveBeenCalledTimes(1);
    rerender(
      <TestRoot
        interactive={false}
        onKeyDown={onKeyDown}
        onPointerLeave={onPointerLeave}
      >
        <circle r={2} />
      </TestRoot>,
    );
    const image = screen.getByRole("img", { name: "Chart" });
    expect(image).not.toHaveAttribute("tabindex");
    expect(image).not.toHaveAttribute("aria-describedby");
    fireEvent.keyDown(image, { key: "ArrowRight" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("announces through a polite live region and translates its strings", () => {
    render(
      <TestRoot
        announcement="Slice: 40"
        height={160}
        messages={{ chart: "Gráfico", gauge: "Indicador" }}
      />,
    );
    expect(screen.getByRole("group", { name: "Gráfico" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Slice: 40");
    expect(screen.getByText(/Indicador$/)).toBeInTheDocument();
  });

  it("shows the loading, empty and error states in place of the plot", () => {
    const onRetry = vi.fn();
    const { rerender, container } = render(
      <TestRoot status="loading">
        <Before />
      </TestRoot>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading test");
    expect(screen.queryByTestId("before")).toBeNull();
    expect(container.querySelector("svg g")).toBeNull();
    rerender(<TestRoot status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<TestRoot onRetry={onRetry} status="error" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The chart could not load",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <TestRoot size={200} summary="A test chart">
        <Overlay />
      </TestRoot>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("useActiveIndex", () => {
  function Probe({
    controlled,
    onChange,
  }: {
    controlled?: number | null;
    onChange: (index: number | null) => void;
  }) {
    const [active, setActive] = useActiveIndex(controlled, onChange);
    return (
      <button onClick={() => setActive(2)} type="button">
        {String(active)}
      </button>
    );
  }

  it("keeps its own index when uncontrolled and always reports changes", () => {
    const onChange = vi.fn();
    const { rerender } = render(<Probe onChange={onChange} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("2");
    expect(onChange).toHaveBeenCalledWith(2);
    rerender(<Probe controlled={0} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("0");
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
