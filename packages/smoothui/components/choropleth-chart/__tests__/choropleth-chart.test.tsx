import { chartColorVar } from "@repo/smoothui/components/chart";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { useReducedMotion } from "motion/react";
import type * as React from "react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { axe } from "vitest-axe";
import {
  ChoroplethBackground,
  ChoroplethChart,
  type ChoroplethChartProps,
  ChoroplethDotGrid,
  ChoroplethFeature,
  type ChoroplethFeatureCollection,
  ChoroplethGraticule,
  ChoroplethMarker,
  ChoroplethTooltip,
  choroplethLayerOf,
  defaultRegionColor,
  useChoropleth,
  useChoroplethCamera,
  withChoroplethLayer,
} from "../index";
import { AUTO_PLAY_LIMIT_MS, useAutoPlayLimit } from "../use-auto-play-limit";

const noop = () => undefined;
const originalMatchMedia = window.matchMedia;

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

/** A clockwise lon/lat rectangle, as d3-geo expects for a polygon's exterior. */
function box(x0: number, y0: number, x1: number, y1: number) {
  return [
    [
      [x0, y0],
      [x0, y1],
      [x1, y1],
      [x1, y0],
      [x0, y0],
    ],
  ];
}

const data: ChoroplethFeatureCollection = {
  features: [
    {
      geometry: { coordinates: box(0, 0, 10, 10), type: "Polygon" },
      id: "a",
      properties: { name: "Alpha", value: 10 },
      type: "Feature",
    },
    {
      geometry: { coordinates: box(20, 0, 30, 10), type: "Polygon" },
      properties: { id: "b", name: "Beta", value: "30" },
      type: "Feature",
    },
    {
      geometry: {
        coordinates: [box(0, 20, 10, 30), box(25, 20, 26, 21)],
        type: "MultiPolygon",
      },
      properties: { name: "Gamma" },
      type: "Feature",
    },
    { geometry: null, properties: null, type: "Feature" },
  ],
  type: "FeatureCollection",
};

function group(container: HTMLElement) {
  const node = container.querySelector<HTMLElement>('[role="group"]');
  if (!node) {
    throw new Error("no map group");
  }
  return node;
}

function live(container: HTMLElement) {
  return (
    container.querySelector('[data-slot="chart-live-region"]')?.textContent ??
    ""
  );
}

function zoom(container: HTMLElement) {
  return Number(
    container
      .querySelector('[data-slot="choropleth-camera"]')
      ?.getAttribute("data-zoom"),
  );
}

function regionPath(container: HTMLElement, key: string) {
  const node = container.querySelector(
    `[data-mark="feature"][data-feature-key="${key}"]`,
  );
  if (!node) {
    throw new Error(`no region ${key}`);
  }
  return node;
}

function plotSvg(container: HTMLElement) {
  const svg = container
    .querySelector('[data-slot="choropleth-camera"]')
    ?.closest("svg");
  if (!svg) {
    throw new Error("no plot svg");
  }
  return svg;
}

function marker(container: HTMLElement, label: string) {
  const node = container.querySelector(
    `[data-mark="marker"][data-label="${label}"]`,
  );
  if (!node) {
    throw new Error(`no marker ${label}`);
  }
  return node;
}

function MapChart(
  props: Partial<ChoroplethChartProps> & { children?: React.ReactNode },
) {
  const { children, ...rest } = props;
  return (
    <ChoroplethChart data={data} {...rest}>
      {children ?? (
        <>
          <ChoroplethBackground />
          <ChoroplethGraticule />
          <ChoroplethFeature
            getFeaturePattern={(feature) =>
              feature.properties?.name === "Gamma" ? "diagonal-up" : null
            }
          />
          <ChoroplethMarker
            coordinates={[5, 5]}
            glow={4}
            label="Capital"
            shape="pin"
            showLabel
            stroke="muted"
          />
          <ChoroplethTooltip hideDelay={0} />
        </>
      )}
    </ChoroplethChart>
  );
}

beforeAll(() => {
  // Motion caches the reduced-motion preference on first read: read it once while motion is allowed.
  mockReducedMotion(false);
  renderHook(() => useReducedMotion());
});

beforeEach(() => {
  mockReducedMotion(true);
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ChoroplethChart rendering", () => {
  it("renders an accessible map with every part", async () => {
    const { container } = render(<MapChart summary="Four regions" />);
    const g = group(container);
    expect(g).toHaveAttribute("aria-label", "Map");
    expect(g).toHaveAttribute("aria-roledescription", "Map");
    expect(g).toHaveAttribute("tabindex", "0");
    expect(g.getAttribute("aria-describedby")?.split(" ")).toHaveLength(2);
    expect(screen.getByText("Four regions")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-mark="feature"]')).toHaveLength(4);
    expect(
      container.querySelectorAll('[data-mark="feature-pattern"]'),
    ).toHaveLength(1);
    expect(
      container.querySelector('[data-slot="choropleth-graticule"]'),
    ).toHaveAttribute("d", expect.stringMatching(/^M/));
    expect(
      container.querySelector('[data-slot="choropleth-background"]'),
    ).not.toBeNull();
    expect(screen.getByText("Capital")).toBeInTheDocument();
    expect(container.querySelector("filter")).not.toBeNull();
    // Gamma has no value: muted track colour. Alpha is the lowest value.
    expect(regionPath(container, "feature-2").getAttribute("fill")).not.toBe(
      regionPath(container, "a").getAttribute("fill"),
    );
    expect(zoom(container)).toBe(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("is a static image when not interactive", () => {
    const { container } = render(
      <MapChart aria-label="Sales" interactive={false} />,
    );
    const img = screen.getByRole("img", { name: "Sales" });
    expect(img).not.toHaveAttribute("tabindex");
    expect(img).not.toHaveAttribute("aria-describedby");
    expect(live(container)).toBe("");
    expect(
      container.querySelector('[data-slot="choropleth-backdrop"]'),
    ).toBeNull();
  });

  it("shows loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <MapChart loadingLabel="Loading map" status="loading" />,
    );
    expect(screen.getByText("Loading map")).toBeInTheDocument();
    rerender(<MapChart status="empty" />);
    expect(screen.getByText("No data to show")).toBeInTheDocument();
    rerender(<MapChart onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("tolerates missing features and custom messages", () => {
    const { container } = render(
      <MapChart
        data={{ type: "FeatureCollection" } as ChoroplethFeatureCollection}
        messages={{ map: "Mapa" }}
      />,
    );
    const g = group(container);
    expect(g).toHaveAttribute("aria-label", "Mapa");
    expect(g).not.toHaveAttribute("tabindex");
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(live(container)).toBe("");
  });

  it("uses a fixed projection, height, margin and initial zoom", () => {
    const { container } = render(
      <MapChart
        center={[10, 10]}
        height={200}
        initialZoom={{ scaleX: 2, translateX: 10, translateY: 5 }}
        margin={{ left: 8, top: 4 }}
        scale={300}
        translate={[100, 100]}
      >
        <ChoroplethFeature fill="chart-3" strokeWidth={1} stroke="comparison" />
      </MapChart>,
    );
    expect(zoom(container)).toBe(2);
    const path = regionPath(container, "a");
    expect(path).toHaveAttribute("fill", chartColorVar("chart-3"));
    expect(path).toHaveAttribute("stroke", chartColorVar("comparison"));
    expect(plotSvg(container)).toHaveAttribute("height", "200");
  });

  it("colours regions from callbacks", () => {
    const { container } = render(
      <MapChart getFeatureValue={() => 5}>
        <ChoroplethFeature
          getFeatureColor={(_, index) => (index === 0 ? "chart-2" : "#fff")}
          getFeatureFill={(_, index) => (index === 1 ? "url(#dither)" : null)}
        />
        <ChoroplethFeature fill="url(#other)" />
      </MapChart>,
    );
    const paths = container.querySelectorAll('[data-mark="feature"]');
    expect(paths[0]).toHaveAttribute("fill", chartColorVar("chart-2"));
    expect(paths[1]).toHaveAttribute("fill", "url(#dither)");
    expect(paths[2]).toHaveAttribute("fill", chartColorVar("chart-1"));
    expect(paths[4]).toHaveAttribute("fill", "url(#other)");
  });
});

describe("ChoroplethChart keyboard", () => {
  it("moves between regions and announces them", () => {
    const { container } = render(
      <MapChart valueFormat={{ maximumFractionDigits: 0 }} />,
    );
    const g = group(container);
    fireEvent.keyDown(g, { key: "Home" });
    expect(live(container)).toBe("Alpha: 10");
    expect(regionPath(container, "a")).toHaveAttribute("data-active");
    fireEvent.keyDown(g, { key: "End" });
    expect(live(container)).toBe("4: No data");
    fireEvent.keyDown(g, { key: "ArrowUp" });
    const previous = live(container);
    expect(previous).not.toBe("4: No data");
    fireEvent.keyDown(g, { key: "ArrowDown" });
    expect(live(container)).toBe("4: No data");
    fireEvent.keyDown(g, { key: "x" });
    expect(live(container)).toBe("4: No data");
    // Keyboard tooltip sits at the region's centroid.
    fireEvent.keyDown(g, { key: "Home" });
    expect(
      container.querySelector('[data-slot="choropleth-tooltip"]'),
    ).toHaveTextContent("Alpha");
    fireEvent.keyDown(g, { key: "Escape" });
    expect(live(container)).toBe("");
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(live(container)).toBe("Alpha: 10");
    fireEvent.blur(g, { relatedTarget: null });
    expect(live(container)).toBe("");
  });

  it("zooms to a region with Enter and back with Escape", () => {
    const { container } = render(<MapChart clickToZoom />);
    const g = group(container);
    fireEvent.keyDown(g, { key: "Enter" });
    expect(zoom(container)).toBe(1);
    fireEvent.keyDown(g, { key: "Home" });
    fireEvent.keyDown(g, { key: "Enter" });
    expect(zoom(container)).toBeGreaterThan(1);
    // Graticule hides while focused.
    expect(
      container.querySelector('[data-slot="choropleth-graticule"]'),
    ).toHaveAttribute("opacity", "0");
    fireEvent.keyDown(g, { key: " " });
    expect(zoom(container)).toBe(1);
    fireEvent.keyDown(g, { key: "Enter" });
    expect(zoom(container)).toBeGreaterThan(1);
    fireEvent.keyDown(g, { key: "Escape" });
    expect(zoom(container)).toBe(1);
    // A region with no geometry cannot be focused.
    fireEvent.keyDown(g, { key: "End" });
    fireEvent.keyDown(g, { key: "Enter" });
    expect(zoom(container)).toBe(1);
  });

  it("zooms with plus and minus", () => {
    const { container } = render(<MapChart zoomEnabled zoomMax={3} />);
    const g = group(container);
    fireEvent.keyDown(g, { key: "+" });
    expect(zoom(container)).toBe(1.5);
    fireEvent.keyDown(g, { key: "=" });
    fireEvent.keyDown(g, { key: "=" });
    expect(zoom(container)).toBe(3);
    fireEvent.keyDown(g, { key: "-" });
    expect(zoom(container)).toBe(2);
    fireEvent.keyDown(g, { key: "_" });
    expect(zoom(container)).toBeCloseTo(1.333, 2);
    fireEvent.keyDown(g, { key: "Escape" });
    expect(zoom(container)).toBe(1);
  });

  it("ignores zoom keys without zoom", () => {
    const { container } = render(<MapChart />);
    fireEvent.keyDown(group(container), { key: "+" });
    expect(zoom(container)).toBe(1);
  });
});

describe("ChoroplethChart pointer", () => {
  it("shows the tooltip for the hovered region", () => {
    const { container } = render(
      <MapChart
        getFeatureName={(f) => `Region ${f.properties?.name ?? "?"}`}
      />,
    );
    const alpha = regionPath(container, "a");
    fireEvent.pointerMove(alpha, { clientX: 40, clientY: 40 });
    const tooltip = container.querySelector('[data-slot="choropleth-tooltip"]');
    expect(tooltip).toHaveTextContent("Region Alpha");
    expect(tooltip).toHaveTextContent("Value");
    expect(tooltip).toHaveTextContent("10");
    expect(live(container)).toBe("Region Alpha: 10");
    // Others fade.
    expect(regionPath(container, "b").parentElement).toHaveAttribute(
      "opacity",
      "0.4",
    );
    fireEvent.pointerMove(regionPath(container, "feature-2"), {
      clientX: 590,
      clientY: 330,
    });
    expect(
      container.querySelector('[data-slot="choropleth-tooltip"]'),
    ).toHaveTextContent("No data");
    fireEvent.pointerLeave(regionPath(container, "feature-2"));
    expect(live(container)).toBe("");
  });

  it("holds the tooltip through the hide delay", async () => {
    const { container } = render(
      <MapChart>
        <ChoroplethFeature />
        <ChoroplethTooltip
          exit={false}
          formatValue={(v) => `${v} units`}
          getFeatureName={() => "Custom name"}
          getFeatureValue={() => Number.NaN}
          hideDelay={60}
          valueLabel="Sales"
        />
      </MapChart>,
    );
    const alpha = regionPath(container, "a");
    fireEvent.pointerMove(alpha, { clientX: 10, clientY: 10 });
    const tooltip = () =>
      container.querySelector('[data-slot="choropleth-tooltip"]');
    expect(tooltip()).toHaveTextContent("Custom name");
    expect(tooltip()).toHaveTextContent("Sales");
    expect(tooltip()).toHaveTextContent("No data");
    fireEvent.pointerLeave(alpha);
    expect(tooltip()).not.toBeNull();
    await waitFor(() => expect(tooltip()).toBeNull());
  });

  it("renders custom tooltip content for regions and markers", () => {
    const { container } = render(
      <MapChart>
        <ChoroplethFeature />
        <ChoroplethMarker coordinates={[25, 5]} label="Port" />
        <ChoroplethTooltip
          content={({ name, value, markerLabel }) => (
            <span>
              {markerLabel ? `marker ${markerLabel}` : `${name}=${value}`}
            </span>
          )}
        />
      </MapChart>,
    );
    fireEvent.pointerMove(regionPath(container, "b"));
    expect(screen.getByText("Beta=30")).toBeInTheDocument();
    fireEvent.pointerMove(marker(container, "Port"));
    expect(screen.getByText("marker Port")).toBeInTheDocument();
    expect(live(container)).toBe("Port");
  });

  it("zooms to a region on click and back on a second click or the backdrop", () => {
    const { container } = render(<MapChart clickToZoom />);
    const alpha = regionPath(container, "a");
    fireEvent.click(alpha);
    expect(zoom(container)).toBeGreaterThan(1);
    // While focused, another region does not take the hover.
    fireEvent.pointerMove(regionPath(container, "b"));
    expect(live(container)).toBe("");
    fireEvent.click(regionPath(container, "a"));
    expect(zoom(container)).toBe(1);
    fireEvent.click(regionPath(container, "b"));
    expect(zoom(container)).toBeGreaterThan(1);
    const backdrop = container.querySelector(
      '[data-slot="choropleth-backdrop"]',
    );
    if (!backdrop) {
      throw new Error("no backdrop");
    }
    fireEvent.click(backdrop);
    expect(zoom(container)).toBe(1);
    fireEvent.click(backdrop);
    expect(zoom(container)).toBe(1);
  });

  it("does not zoom on click without clickToZoom", () => {
    const { container } = render(<MapChart />);
    fireEvent.click(regionPath(container, "a"));
    fireEvent.click(marker(container, "Capital"));
    expect(zoom(container)).toBe(1);
  });

  it("zooms to a marker on click", () => {
    const { container } = render(<MapChart clickToZoom focusMaxZoom={8} />);
    const capital = marker(container, "Capital");
    fireEvent.pointerMove(capital);
    expect(
      container.querySelector('[data-slot="choropleth-tooltip"]'),
    ).toHaveTextContent("Capital");
    fireEvent.pointerLeave(capital);
    fireEvent.click(capital);
    expect(zoom(container)).toBe(4);
    // Another region is not hovered while a marker is focused.
    fireEvent.pointerMove(regionPath(container, "a"));
    expect(live(container)).toBe("");
    fireEvent.click(marker(container, "Capital"));
    expect(zoom(container)).toBe(1);
  });

  it("pans by dragging and zooms with the wheel", () => {
    const { container } = render(<MapChart clickToZoom zoomEnabled />);
    const svg = plotSvg(container);
    const camera = () =>
      container
        .querySelector('[data-slot="choropleth-camera"]')
        ?.getAttribute("transform");
    fireEvent.pointerDown(svg, { button: 2, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 50, clientY: 50 });
    expect(camera()).toBe("translate(0,0) scale(1)");

    fireEvent.pointerDown(svg, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 11, clientY: 11 });
    expect(camera()).toBe("translate(0,0) scale(1)");
    fireEvent.pointerMove(svg, { clientX: 50, clientY: 30 });
    expect(camera()).toBe("translate(40,20) scale(1)");
    fireEvent.pointerUp(svg);
    // The click that ends a drag does not zoom.
    fireEvent.click(regionPath(container, "a"));
    expect(zoom(container)).toBe(1);

    fireEvent.pointerDown(svg, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 30, clientY: 10 });
    fireEvent.pointerCancel(svg);
    const backdrop = container.querySelector(
      '[data-slot="choropleth-backdrop"]',
    );
    if (backdrop) {
      fireEvent.click(backdrop);
    }

    fireEvent.wheel(svg, { clientX: 100, clientY: 100, deltaY: -500 });
    expect(zoom(container)).toBeGreaterThan(1);
    fireEvent.wheel(svg, { deltaY: 100_000 });
    expect(zoom(container)).toBe(0.5);
  });

  it("ignores drags when zoom is off", () => {
    const { container } = render(<MapChart />);
    const svg = plotSvg(container);
    fireEvent.pointerDown(svg, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 50, clientY: 50 });
    fireEvent.pointerUp(svg);
    fireEvent.wheel(svg, { deltaY: -500 });
    expect(zoom(container)).toBe(1);
  });
});

describe("ChoroplethChart camera flights and perspective", () => {
  it("flies the camera when motion is allowed", async () => {
    mockReducedMotion(false);
    const { container } = render(
      <MapChart
        clickToZoom
        zoomTransition={{ duration: 30, ease: [0, 0, 1, 1] }}
      />,
    );
    fireEvent.click(regionPath(container, "a"));
    await waitFor(() => expect(zoom(container)).toBeGreaterThan(2));
  });

  it("tilts with a perspective and follows the pointer", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      bottom: 300,
      height: 300,
      left: 0,
      right: 600,
      toJSON: noop,
      top: 0,
      width: 600,
      x: 0,
      y: 0,
    });
    const { container, rerender } = render(
      <MapChart
        clickToZoom
        perspective={{
          depth: 900,
          edgeFade: 10,
          overview: { tilt: 10, view: "pointer" },
        }}
      />,
    );
    const stage = container.querySelector<HTMLElement>(
      '[style*="perspective"]',
    );
    expect(stage?.style.perspective).toBe("900px");
    const svg = plotSvg(container);
    fireEvent.pointerMove(svg, { clientX: 500, clientY: 10 });
    fireEvent.pointerLeave(svg);
    fireEvent.click(regionPath(container, "b"));
    expect(zoom(container)).toBeGreaterThan(1);
    for (const view of ["west", "east", "flat"] as const) {
      rerender(
        <MapChart
          clickToZoom
          perspective={{
            focus: { tilt: 5, view, yaw: 10 },
            overview: { view },
          }}
        />,
      );
      expect(zoom(container)).toBeGreaterThan(1);
    }
    rerender(
      <MapChart clickToZoom perspective={{ focus: { view: "auto" } }} />,
    );
    fireEvent.click(regionPath(container, "a"));
    rerender(<MapChart clickToZoom perspective={{}} />);
    expect(container.querySelector('[style*="perspective"]')).not.toBeNull();
  });
});

describe("ChoroplethDotGrid", () => {
  it("draws land and ocean dots and handles hover", () => {
    const { container } = render(
      <MapChart clickToZoom>
        <ChoroplethDotGrid gap={6} />
        <ChoroplethTooltip />
      </MapChart>,
    );
    const land = container.querySelectorAll('[data-mark="feature-dots"]');
    expect(land.length).toBeGreaterThanOrEqual(3);
    const ocean = container.querySelector('[data-mark="ocean-dots"]');
    expect(ocean?.getAttribute("d")).toMatch(/^M/);
    expect(container.querySelector("mask")).not.toBeNull();
    fireEvent.pointerMove(land[0]);
    expect(live(container)).not.toBe("");
    fireEvent.click(land[0]);
    expect(zoom(container)).toBeGreaterThan(1);
    expect(container.querySelector('[data-mark="ocean-dots"]')).toHaveAttribute(
      "opacity",
      "0",
    );
  });

  it("supports square lattices, flat fills and no ocean", () => {
    const { container, rerender } = render(
      <MapChart>
        <ChoroplethDotGrid
          edgeFade={0}
          fill="chart-2"
          gap={1}
          lattice="square"
          showOcean={false}
        />
      </MapChart>,
    );
    expect(container.querySelector('[data-mark="ocean-dots"]')).toBeNull();
    expect(container.querySelector("mask")).toBeNull();
    const dots = container.querySelector('[data-mark="feature-dots"]');
    expect(dots).toHaveAttribute("fill", chartColorVar("chart-2"));
    rerender(
      <MapChart>
        <ChoroplethDotGrid
          getFeatureColor={() => "chart-4"}
          hideOceanOnFocus={false}
        />
      </MapChart>,
    );
    expect(
      container.querySelector('[data-mark="feature-dots"]'),
    ).toHaveAttribute("fill", chartColorVar("chart-4"));
  });
});

describe("ChoroplethMarker", () => {
  it("draws each shape and skips unprojectable points", () => {
    const { container } = render(
      <MapChart>
        <ChoroplethMarker coordinates={[1, 1]} label="Circle" />
        <ChoroplethMarker coordinates={[2, 2]} label="Square" shape="square" />
        <ChoroplethMarker
          coordinates={[3, 3]}
          label="Diamond"
          shape="diamond"
        />
        <ChoroplethMarker
          coordinates={[4, 4]}
          label="Triangle"
          shape="triangle"
        />
        <ChoroplethMarker coordinates={[0, 90]} label="Pole" />
        <ChoroplethMarker coordinates={[Number.NaN, 0]} label="Nowhere" />
      </MapChart>,
    );
    const markers = container.querySelectorAll('[data-mark="marker"]');
    expect([...markers].map((m) => m.getAttribute("data-label"))).toEqual([
      "Circle",
      "Square",
      "Diamond",
      "Triangle",
      // Mercator clamps the pole to a finite point; NaN does not project.
      "Pole",
    ]);
  });

  it("pulses on hover and always, then stops after the limit", () => {
    mockReducedMotion(false);
    vi.useFakeTimers();
    const { container } = render(
      <MapChart>
        <ChoroplethMarker coordinates={[5, 5]} label="Hover" />
        <ChoroplethMarker coordinates={[25, 5]} label="Always" pulse="always" />
        <ChoroplethMarker coordinates={[15, 5]} label="Never" pulse="none" />
      </MapChart>,
    );
    const pulses = () =>
      container.querySelectorAll('[data-slot="choropleth-marker-pulse"]')
        .length;
    expect(pulses()).toBe(1);
    fireEvent.pointerMove(marker(container, "Hover"));
    expect(pulses()).toBe(2);
    act(() => {
      vi.advanceTimersByTime(AUTO_PLAY_LIMIT_MS + 10);
    });
    expect(pulses()).toBe(0);
  });
});

describe("Choropleth context helpers", () => {
  it("drives the camera from a custom part", () => {
    let api: ReturnType<typeof useChoroplethCamera> | null = null;
    function Driver() {
      api = useChoroplethCamera();
      return null;
    }
    const { container } = render(
      <MapChart zoomEnabled>
        <ChoroplethFeature />
        <Driver />
      </MapChart>,
    );
    const camera = () => {
      if (!api) {
        throw new Error("no api");
      }
      return api;
    };
    act(() => camera().focusFeature("b"));
    expect(camera().focusedKey).toBe("b");
    expect(zoom(container)).toBeGreaterThan(1);
    act(() => camera().zoomBy(2));
    act(() => camera().reset());
    expect(zoom(container)).toBe(1);
    act(() => camera().focusFeature("missing"));
    act(() => camera().focusFeature(99));
    expect(camera().focusedKey).toBeNull();
    act(() => camera().focusPoint([5, 5]));
    expect(camera().focusedKey).toBe("5,5");
    act(() => camera().focusPoint([0, 90]));
    expect(camera().transform.k).toBeGreaterThan(1);
  });

  it("picks default region colours", () => {
    let colors: string[] = [];
    function Probe() {
      const chart = useChoropleth();
      colors = [
        defaultRegionColor(chart, null),
        defaultRegionColor(chart, 10),
        defaultRegionColor(chart, 30, "chart-2"),
        defaultRegionColor({ ...chart, valueExtent: null }, 3),
        defaultRegionColor({ ...chart, valueExtent: [5, 5] }, 5),
      ];
      return null;
    }
    render(
      <MapChart>
        <Probe />
      </MapChart>,
    );
    expect(colors[0]).not.toContain("color-mix");
    expect(colors[1]).toContain("12%");
    expect(colors[2]).toContain("100%");
    expect(colors[3]).toBe(chartColorVar("chart-1"));
    expect(colors[4]).toContain("100%");
  });

  it("knows its layers and throws outside the chart", () => {
    const Part = withChoroplethLayer(() => null, "html");
    expect(choroplethLayerOf(<Part />)).toBe("html");
    expect(choroplethLayerOf(<div />)).toBe("camera");
    expect(choroplethLayerOf(<ChoroplethBackground />)).toBe("background");
    expect(() => renderHook(() => useChoropleth())).toThrow(
      "Choropleth parts must be rendered inside ChoroplethChart.",
    );
  });
});

describe("useAutoPlayLimit", () => {
  it("expires after the limit and restarts on a new key", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ active, key }) => useAutoPlayLimit(active, key),
      { initialProps: { active: true, key: "a" } },
    );
    act(() => {
      vi.advanceTimersByTime(AUTO_PLAY_LIMIT_MS);
    });
    expect(result.current).toBe(true);
    rerender({ active: true, key: "b" });
    expect(result.current).toBe(false);
    rerender({ active: false, key: "b" });
    expect(result.current).toBe(false);
  });
});
