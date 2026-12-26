import { curveLinear } from "d3-shape";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import {
  defaultRadialLayout,
  RadialArea,
  RadialAxis,
  RadialBar,
  RadialCenter,
  RadialChart,
  RadialDotBar,
  RadialLegend,
  RadialLine,
  RadialRingBar,
  RadialScrubber,
  radialSeriesColor,
  radialTimeOf,
  useRadialChart,
} from "../index";
import { radialCurve, radialValueAtAngle } from "../radial-path";

/** 24 hourly bins; steps and goal stop after 17:00, the ghost covers the rest. */
const HOURS = Array.from({ length: 24 }, (_, h) => ({
  goal: h <= 17 ? 40 : null,
  plan: 50,
  runs: h <= 17 ? (h % 4) * 10 : null,
  steps: h <= 17 ? 100 + h * 10 : null,
  time: String(h).padStart(2, "0"),
}));

const SERIES = [
  { color: "chart-1" as const, dataKey: "steps", label: "Steps" },
  {
    dataKey: "runs",
    emphasize: true,
    label: "Runs",
    pattern: "dots" as const,
    rampFrom: 0.4,
  },
];

const MONTHS = Array.from({ length: 12 }, (_, m) => ({
  date: Date.UTC(2026, m, 15),
  rain: 20 + m * 5,
}));

const TEAMS = [
  { a: 30, b: 20, team: "North" },
  { a: 50, b: 10, team: "South" },
  { a: 10, b: 0, team: "West" },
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

function Day(props: Partial<React.ComponentProps<typeof RadialChart>>) {
  return (
    <RadialChart
      data={HOURS}
      locale="en-US"
      series={SERIES}
      summary="Steps by hour"
      {...props}
    >
      <RadialAxis />
      <RadialBar ghostDataKey="plan" />
      <RadialLine dataKey="goal" />
      <RadialScrubber />
      <RadialCenter />
      <RadialLegend />
    </RadialChart>
  );
}

/** Pointer position over bin `bin` of `count` on a full 600 px circle centred at (300, 300). */
function pointAt(bin: number, count: number, r = 200) {
  const angle = ((bin + 0.5) * 360) / count;
  const a = (angle * Math.PI) / 180;
  return { clientX: 300 + r * Math.sin(a), clientY: 300 - r * Math.cos(a) };
}

describe("radial helpers", () => {
  it("reads times, colours and curves", () => {
    expect(radialTimeOf(new Date("x"))).toBeNull();
    expect(radialTimeOf(new Date(5))).toBe(5);
    expect(radialTimeOf(Number.POSITIVE_INFINITY)).toBeNull();
    expect(radialTimeOf(7)).toBe(7);
    expect(radialTimeOf("2026-01-01T00:00:00Z")).toBe(Date.UTC(2026, 0, 1));
    expect(radialTimeOf("never")).toBeNull();
    expect(radialTimeOf({})).toBeNull();
    expect(radialSeriesColor(undefined, 1)).toBe("var(--color-chart-2)");
    expect(radialCurve(curveLinear, true)).toBe(curveLinear);
    expect(radialCurve("basis", false)).not.toBe(radialCurve("basis", true));
    expect(radialCurve("linear", true)).not.toBe(radialCurve("linear", false));
    expect(defaultRadialLayout.center).toBeLessThan(
      defaultRadialLayout.bandInner,
    );
  });

  it("interpolates a value between bin centres, across gaps and past the ends", () => {
    const base = {
      binCount: 4,
      data: [{ v: 0 }, { v: 10 }, { v: null }, { v: 30 }],
      endAngle: 360,
      fullCircle: true,
      startAngle: 0,
    };
    const chart = base as unknown as Parameters<typeof radialValueAtAngle>[0];
    expect(radialValueAtAngle(chart, "v", 45)).toBe(0);
    expect(radialValueAtAngle(chart, "v", 90)).toBe(5);
    expect(radialValueAtAngle(chart, "v", 160)).toBe(10);
    expect(radialValueAtAngle(chart, "v", 200)).toBeNull();
    expect(radialValueAtAngle(chart, "v", 290)).toBe(30);
    expect(radialValueAtAngle(chart, "v", 250)).toBeNull();
    expect(radialValueAtAngle(chart, "v", 359)).toBeCloseTo(15.33, 1);
    const partial = {
      ...base,
      endAngle: 180,
      fullCircle: false,
    } as unknown as Parameters<typeof radialValueAtAngle>[0];
    expect(radialValueAtAngle(partial, "v", 1)).toBe(0);
    expect(radialValueAtAngle(partial, "v", 179)).toBe(30);
    expect(
      radialValueAtAngle(
        { ...base, binCount: 0 } as unknown as typeof chart,
        "v",
        10,
      ),
    ).toBeNull();
    expect(
      radialValueAtAngle(
        { ...base, endAngle: 0 } as unknown as typeof chart,
        "v",
        10,
      ),
    ).toBeNull();
    expect(
      radialValueAtAngle(
        { ...base, data: [{}, {}, {}, {}] } as unknown as typeof chart,
        "w",
        10,
      ),
    ).toBeNull();
  });
});

describe("RadialChart", () => {
  it("draws bars for present bins, ghosts for future ones and the axis", () => {
    const { container } = render(<Day />);
    const steps = container.querySelectorAll(
      '[data-series="steps"] [data-mark="bar"]',
    );
    expect(steps).toHaveLength(18);
    // Hours 0, 4, 8, 12 and 16 have no runs.
    expect(
      container.querySelectorAll('[data-series="runs"] [data-mark="bar"]'),
    ).toHaveLength(13);
    expect(container.querySelectorAll('[data-mark="ghost-bar"]')).toHaveLength(
      6,
    );
    expect(container.querySelectorAll('[data-mark="axis-tick"]')).toHaveLength(
      24,
    );
    expect(
      Array.from(container.querySelectorAll('[data-mark="axis-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["00", "06", "12", "18"]);
    expect(container.querySelector('[data-mark="line"]')).toHaveAttribute("d");
    expect(container.querySelector('[data-mark="now-marker"]')).not.toBeNull();
  });

  it("shows the totals in the centre and the legend", () => {
    const { container } = render(<Day />);
    const center = container.querySelector('[data-slot="radial-center"]');
    // Steps 100..270 over 18 hours = 3,330; runs 0,10,20,30 repeating to 17:00 = 250.
    expect(center).toHaveTextContent("3,580");
    expect(center).toHaveTextContent("Total");
    const legend = screen.getByRole("list", { name: "Series" });
    expect(legend).toHaveTextContent("Steps3,330");
    expect(legend).toHaveTextContent("Runs250");
  });

  it("moves between bins from the keyboard and announces every series", () => {
    const onHoverChange = vi.fn();
    const { container } = render(<Day onHoverChange={onHoverChange} />);
    const plot = screen.getByRole("group");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole("status")).toHaveTextContent(
      "00: Steps 100, Runs 0",
    );
    fireEvent.keyDown(plot, { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("23: Steps –, Runs –");
    const center = container.querySelector('[data-slot="radial-center"]');
    expect(center).toHaveTextContent("23");
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(onHoverChange).toHaveBeenLastCalledWith(22);
    fireEvent.keyDown(plot, { key: "p" });
    expect(onHoverChange).toHaveBeenCalledTimes(3);
    fireEvent.blur(plot);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("hovers the bin under the pointer and ignores the hole and the outside", () => {
    const onHoverChange = vi.fn();
    const { container } = render(<Day onHoverChange={onHoverChange} />);
    const hit = container.querySelector(
      '[data-slot="chart-hit-area"]',
    ) as Element;
    fireEvent.pointerMove(hit, pointAt(5, 24));
    expect(onHoverChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("status")).toHaveTextContent("05: Steps 150");
    const faded = container.querySelectorAll('[data-series="steps"] > g');
    expect(faded[0]).toHaveAttribute("opacity", "0.35");
    expect(faded[5]).toHaveAttribute("opacity", "1");
    expect(container.querySelector('[data-mark="active-dot"]')).not.toBeNull();
    fireEvent.pointerDown(hit, pointAt(20, 24));
    expect(onHoverChange).toHaveBeenLastCalledWith(20);
    fireEvent.pointerMove(hit, pointAt(3, 24, 10));
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    fireEvent.pointerMove(hit, pointAt(3, 24, 400));
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    fireEvent.pointerMove(hit, pointAt(3, 24));
    fireEvent.pointerLeave(hit);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
  });

  it("dims the other series while a legend item is hovered", () => {
    const { container } = render(<Day />);
    fireEvent.pointerEnter(
      container.querySelector('[data-legend-item="runs"]') as Element,
    );
    expect(container.querySelector('g[data-series="steps"]')).toHaveAttribute(
      "opacity",
      "0.2",
    );
    fireEvent.pointerLeave(screen.getByRole("list"));
    expect(container.querySelector('g[data-series="steps"]')).toHaveAttribute(
      "opacity",
      "1",
    );
  });

  it("renders a custom centre and formats it with its own options", () => {
    const render1 = vi.fn(({ index, isFuture, label, values }) => (
      <span>{`${index}|${isFuture}|${label}|${values.steps}`}</span>
    ));
    render(
      <RadialChart data={HOURS} hoveredIndex={20} series={SERIES}>
        <RadialCenter>{render1}</RadialCenter>
      </RadialChart>,
    );
    expect(screen.getByText("20|true|20|0")).toBeInTheDocument();
    const { container } = render(
      <RadialChart data={HOURS} locale="de-DE" series={SERIES}>
        <RadialCenter
          defaultLabel="Summe"
          formatOptions={{ currency: "EUR", style: "currency" }}
          prefix="="
          suffix="!"
        />
      </RadialChart>,
    );
    const center = container.querySelector('[data-slot="radial-center"]');
    expect(center).toHaveTextContent(/[=]3\.580,00\s€!/u);
    expect(center).toHaveTextContent("Summe");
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
    const { container } = render(<Day />);
    expect(
      container.querySelector('[data-slot="chart-center-stat-value"]'),
    ).toHaveAttribute("data-fit", "full");
  });

  it("stacks, dithers, ramps, patterns and rounds bars", () => {
    const { container } = render(
      <RadialChart data={HOURS} maxValue="stacked" series={SERIES}>
        <RadialBar cornerRadius={4} stackGap={2} />
        <RadialBar dither fill="url(#ignored)" maxValue={500} padAngle={0} />
        <RadialBar fill={{ steps: "url(#mine)" }} />
      </RadialChart>,
    );
    const layers = container.querySelectorAll('[data-slot="radial-bar"]');
    expect(layers[0].querySelector("radialGradient")).not.toBeNull();
    expect(
      layers[0].querySelectorAll('[data-series="runs"] path[fill^="url(#"]')
        .length,
    ).toBeGreaterThan(0);
    expect(
      layers[1].querySelectorAll('[data-slot="polar-dither-pattern"]'),
    ).toHaveLength(2);
    expect(
      layers[1].querySelector('[data-series="steps"] [data-mark="bar"]'),
    ).toHaveAttribute("fill", expect.stringMatching(/bar-dither-0\)$/));
    expect(
      layers[2].querySelector('[data-series="steps"] [data-mark="bar"]'),
    ).toHaveAttribute("fill", "url(#mine)");
    const tallest = Math.max(
      ...Array.from(
        layers[1].querySelectorAll('[data-series="steps"] [data-mark="bar"]'),
      ).map((b) => Number(b.getAttribute("data-radius"))),
    );
    expect(tallest).toBeLessThan(defaultRadialLayout.bandOuter * 300);
  });

  it("draws dots by row, with patterns, ghosts, annotations and dither", () => {
    const { container } = render(
      <RadialChart data={HOURS} series={SERIES}>
        <RadialDotBar
          annotations={[
            { index: 10, label: "Peak" },
            { color: "positive", index: 2, label: "Early" },
            { index: 99, label: "Nowhere" },
          ]}
          ghostDataKey="plan"
          patterns={{
            ghost: "grid",
            runs: { preset: "dots", stroke: "none", units: "chart" },
          }}
          rows={10}
        />
      </RadialChart>,
    );
    const dots = container.querySelectorAll('[data-mark="dot"]');
    expect(dots.length).toBeGreaterThan(18);
    expect(
      container.querySelectorAll('[data-mark="ghost-dot"]').length,
    ).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-mark="annotation"]')).toHaveLength(
      2,
    );
    expect(screen.getByText("Peak")).toBeInTheDocument();
    expect(container.querySelectorAll("defs pattern").length).toBe(2);
    const { container: dithered } = render(
      <RadialChart data={HOURS} series={SERIES}>
        <RadialDotBar dither layout="columns" maxValue={400} />
        <RadialDotBar dither={{ tint: 0 }} fill="url(#x)" />
        <RadialDotBar fill={{ steps: "url(#own)" }} />
      </RadialChart>,
    );
    const layers = dithered.querySelectorAll('[data-slot="radial-dot-bar"]');
    const lit = Number(
      layers[0].querySelector('[data-mark="dots"]')?.getAttribute("data-count"),
    );
    const off = Number(
      layers[0]
        .querySelector('[data-mark="dots-dither-off"]')
        ?.getAttribute("data-count"),
    );
    expect(lit + off).toBeGreaterThan(0);
    expect(layers[1].querySelector('[data-mark="dots-dither-off"]')).toBeNull();
    expect(
      layers[2].querySelector('[data-series="steps"] [data-mark="dots"]'),
    ).toHaveAttribute("fill", "url(#own)");
  });

  it("draws lines open or closed, dashed, filled, dithered and delayed", () => {
    const loop = HOURS.map((h) => ({ ...h, steps: 100 }));
    const { container } = render(
      <RadialChart data={loop} series={SERIES} trackNow={false}>
        <RadialLine dataKey="steps" dash fill />
        <RadialLine curve="linear" dash="2 2" dataKey="plan" dither />
        <RadialLine
          closed={false}
          dataKey="steps"
          enterDelay={0.2}
          fill="url(#own)"
          markerRadius={3}
          showMarkers={false}
          showNowMarker
          stroke="positive"
          strokeOpacity={0.5}
        />
      </RadialChart>,
    );
    const lines = container.querySelectorAll('[data-slot="radial-line"]');
    expect(lines[0]).toHaveAttribute("data-series", "steps");
    expect(lines[1]).toHaveAttribute("data-comparison", "plan");
    expect(lines[0].querySelector('[data-mark="line"]')).toHaveAttribute(
      "stroke-dasharray",
      "4 12",
    );
    expect(lines[0].querySelector('[data-mark="now-marker"]')).toBeNull();
    expect(lines[0].querySelector("radialGradient")).not.toBeNull();
    expect(lines[1].querySelector('[data-mark="line-area"]')).toHaveAttribute(
      "fill",
      expect.stringMatching(/-dither\)$/),
    );
    expect(lines[2].querySelector("clipPath")).not.toBeNull();
    expect(lines[2].querySelector('[data-mark="line-area"]')).toHaveAttribute(
      "fill",
      "url(#own)",
    );
    expect(lines[2].querySelector('[data-mark="now-marker"]')).not.toBeNull();
  });

  it("draws stacked, overlaid, keyed and banded areas with ghosts", () => {
    const { container } = render(
      <RadialChart data={HOURS} hoveredIndex={3} series={SERIES}>
        <RadialArea ghostDataKey="plan" stroke="both" />
        <RadialArea dither stacked={false} strokeDasharray="4 4" />
        <RadialArea fill="url(#own)" stacked={false} stroke="none" />
        <RadialArea fill={false} stroke="none" />
        <RadialArea
          baseDataKey="runs"
          color="positive"
          curve="linear"
          dataKey="steps"
          rampFrom={0.5}
        />
        <RadialArea activeDotMotion="none" dataKey="plan" maxValue={200} />
      </RadialChart>,
    );
    const layers = container.querySelectorAll('[data-slot="radial-area"]');
    expect(layers).toHaveLength(6);
    expect(layers[0].querySelector('[data-mark="ghost-area"]')).not.toBeNull();
    expect(layers[0].querySelectorAll('[data-mark="area"]')).toHaveLength(2);
    // Stacked series snap their dot to the hovered bin; overlaid ones ride the edge.
    expect(layers[0].querySelectorAll('[data-mark="active-dot"]')).toHaveLength(
      2,
    );
    expect(
      layers[1].querySelector('[data-mark="area"]')?.getAttribute("fill"),
    ).toMatch(/area-dither-0\)$/);
    expect(layers[1].querySelectorAll('[data-mark="active-dot"]')).toHaveLength(
      2,
    );
    expect(layers[2].querySelector('[data-mark="area"]')).toHaveAttribute(
      "fill",
      "url(#own)",
    );
    expect(layers[2].querySelector('[data-mark="area-edge"]')).toBeNull();
    expect(layers[3].querySelector('[data-mark="area"]')).toHaveAttribute(
      "fill",
      "none",
    );
    expect(layers[4].querySelector('[data-mark="area-edge"]')).toHaveAttribute(
      "stroke",
      "var(--color-success)",
    );
    expect(layers[5]).toHaveTextContent("");
    expect(layers[5].querySelector("[data-comparison='plan']")).not.toBeNull();
  });

  it("draws one ring per category on an angular chart and hovers by ring", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <RadialChart
        data={TEAMS}
        endAngle={270}
        onHoverChange={onHoverChange}
        orientation="angular"
        series={[
          { dataKey: "a", label: "A" },
          { dataKey: "b", label: "B", pattern: "grid" },
        ]}
        xDataKey="team"
      >
        <RadialAxis labelFormat={(v) => String(v).toUpperCase()} />
        <RadialRingBar cornerRadius="round" segmentGap={2} />
        <RadialRingBar cornerRadius={3} dither maxValue={100} track={false} />
        <RadialRingBar fill={{ a: "url(#a)" }} trackColor="muted" />
        <RadialScrubber />
      </RadialChart>,
    );
    const layers = container.querySelectorAll('[data-slot="radial-ring-bar"]');
    expect(
      layers[0].querySelectorAll('[data-slot="radial-ring"]'),
    ).toHaveLength(3);
    // West has no B, so only five segments.
    expect(
      layers[0].querySelectorAll('[data-mark="ring-segment"]'),
    ).toHaveLength(5);
    expect(layers[1].querySelector('[data-mark="ring-track"]')).toBeNull();
    expect(
      layers[1].querySelector('[data-mark="ring-segment"]'),
    ).toHaveAttribute("fill", expect.stringMatching(/ring-dither-0\)$/));
    expect(
      layers[2].querySelector('[data-series="a"] [data-mark="ring-segment"]'),
    ).toHaveAttribute("fill", "url(#a)");
    expect(screen.getByText("NORTH")).toBeInTheDocument();
    expect(
      container.querySelectorAll('[data-mark="value-tick"]').length,
    ).toBeGreaterThan(0);
    expect(container.querySelector('[data-slot="radial-scrubber"]')).toBeNull();
    const hit = container.querySelector(
      '[data-slot="chart-hit-area"]',
    ) as Element;
    // Rings sit between 40.8% and 83% of the radius (122 to 249 px here, ~42 px each).
    const svg = container.querySelector("svg") as SVGSVGElement;
    const cx = Number(
      svg
        .querySelector("g")
        ?.getAttribute("transform")
        ?.match(/\(([\d.]+)/)?.[1],
    );
    const cy = Number(
      svg
        .querySelector("g")
        ?.getAttribute("transform")
        ?.match(/,([\d.]+)\)/)?.[1],
    );
    fireEvent.pointerMove(hit, { clientX: cx, clientY: cy - 140 });
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
    fireEvent.pointerOut(hit, { pointerType: "touch" });
    expect(onHoverChange).toHaveBeenLastCalledWith(0);
    fireEvent.pointerCancel(hit, { pointerType: "touch" });
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    fireEvent.pointerMove(hit, { clientX: cx, clientY: cy - 140 });
    fireEvent.pointerMove(hit, { clientX: cx, clientY: cy - 5 });
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    expect(
      layers[0].querySelector('[data-slot="radial-ring"]'),
    ).toHaveAttribute("opacity", "1");
  });

  it("labels band and time charts and draws value rings", () => {
    const { container } = render(
      <RadialChart
        angleType="band"
        data={TEAMS}
        maxValue="auto"
        series={[{ dataKey: "a" }]}
        xDataKey="team"
      >
        <RadialAxis
          centerGradient
          labelEvery={2}
          valueTickFormat={(v) => `${v}u`}
          valueTicks={3}
        />
        <RadialAxis
          labelOrientation="tangential"
          labels={["N", "E", "S", "W"]}
          showCircle={false}
          showValueLabels={false}
          valueTicks={[10, 20]}
        />
        <RadialAxis labels={false} />
      </RadialChart>,
    );
    const axes = container.querySelectorAll('[data-slot="radial-axis"]');
    expect(axes[0].querySelector("radialGradient")).not.toBeNull();
    expect(
      Array.from(axes[0].querySelectorAll('[data-mark="axis-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["North", "West"]);
    expect(axes[0].querySelector('[data-mark="axis-label"]')).toHaveAttribute(
      "transform",
    );
    expect(
      axes[0].querySelectorAll('[data-mark="value-ring"]').length,
    ).toBeGreaterThan(1);
    expect(axes[0]).toHaveTextContent("u");
    expect(axes[1].querySelectorAll('[data-mark="axis-label"]')).toHaveLength(
      4,
    );
    expect(
      axes[1].querySelector('[data-slot="radial-axis-circle"]'),
    ).toBeNull();
    expect(axes[1].querySelectorAll('[data-mark="value-ring"]')).toHaveLength(
      2,
    );
    expect(axes[2].querySelectorAll('[data-mark="axis-label"]')).toHaveLength(
      0,
    );

    const { container: time } = render(
      <RadialChart
        angleType="time"
        data={MONTHS}
        formatX={(d) => `D${(d as Date).getUTCMonth()}`}
        locale="en-US"
        series={[{ dataKey: "rain", label: "Rain" }]}
        xDataKey="date"
      >
        <RadialAxis />
        <RadialAxis
          timeLabelPosition="tick"
          timeTickFormat={(d) => `M${d.getUTCMonth() + 1}`}
          timeTicks={[Date.UTC(2026, 0, 1), new Date(Date.UTC(2026, 6, 1))]}
        />
      </RadialChart>,
    );
    const timeAxes = time.querySelectorAll('[data-slot="radial-axis"]');
    expect(timeAxes[0]).toHaveTextContent("Feb");
    expect(
      Array.from(timeAxes[1].querySelectorAll('[data-mark="axis-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["M1", "M7"]);
    fireEvent.keyDown(screen.getAllByRole("group").at(-1) as Element, {
      key: "Home",
    });
    expect(screen.getAllByRole("status").at(-1)).toHaveTextContent("Rain 20");
  });

  it("crops a partial arc, labels its clock and ignores bins outside it", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <RadialChart
        data={HOURS}
        endAngle={90}
        minValue="auto"
        niceValues={false}
        onHoverChange={onHoverChange}
        series={SERIES}
        startAngle={-90}
        valueKeys={["plan"]}
      >
        <RadialAxis valueTicks={2} />
        <RadialScrubber rest="hidden" />
        <RadialLine dataKey="steps" />
        <RadialArea dataKey="steps" />
      </RadialChart>,
    );
    expect(
      Array.from(container.querySelectorAll('[data-mark="axis-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["00", "06", "12", "18", "24"]);
    expect(
      container.querySelector('[data-mark="value-ring"] path'),
    ).not.toBeNull();
    expect(container.querySelector('[data-slot="radial-scrubber"]')).toBeNull();
    const svg = container.querySelector("svg") as SVGSVGElement;
    const height = Number(svg.getAttribute("height"));
    expect(height).toBeLessThan(Number(svg.getAttribute("width")));
    const hit = container.querySelector(
      '[data-slot="chart-hit-area"]',
    ) as Element;
    const match = svg
      .querySelector("g")
      ?.getAttribute("transform")
      ?.match(/translate\(([\d.]+),([\d.]+)\)/);
    const cx = Number(match?.[1]);
    const cy = Number(match?.[2]);
    fireEvent.pointerMove(hit, { clientX: cx, clientY: cy + 200 });
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    fireEvent.pointerMove(hit, { clientX: cx + 1, clientY: cy - 200 });
    expect(onHoverChange).toHaveBeenLastCalledWith(12);
  });

  it("uses the scrubber variants and rests on now", () => {
    const { container } = render(
      <RadialChart data={HOURS} series={SERIES}>
        <RadialScrubber variant="gradient" />
        <RadialScrubber dashArray="1 1" dotRadius={6} variant="dashed" />
        <RadialScrubber color="positive" showDot={false} />
      </RadialChart>,
    );
    const scrubbers = container.querySelectorAll(
      '[data-slot="radial-scrubber"]',
    );
    expect(scrubbers).toHaveLength(3);
    expect(scrubbers[0].querySelector("linearGradient")).not.toBeNull();
    expect(scrubbers[0].querySelector("circle")).toBeNull();
    expect(scrubbers[1].querySelector("line")).toHaveAttribute(
      "stroke-dasharray",
      "1 1",
    );
    expect(scrubbers[1].querySelector("circle")).toHaveAttribute("r", "6");
    expect(scrubbers[2].querySelector("circle")).toBeNull();
    const { container: idle } = render(
      <RadialChart data={HOURS} series={SERIES} trackNow={false}>
        <RadialScrubber />
      </RadialChart>,
    );
    expect(idle.querySelector('[data-slot="radial-scrubber"]')).toBeNull();
  });

  it("renders legend values with a custom format or hides them", () => {
    render(
      <RadialChart data={HOURS} series={SERIES}>
        <RadialLegend formatValue={(v) => `${v} st`} />
        <RadialLegend aria-label="Key" showValues={false} />
      </RadialChart>,
    );
    expect(screen.getByRole("list", { name: "Series" })).toHaveTextContent(
      "3330 st",
    );
    expect(screen.getByRole("list", { name: "Key" })).not.toHaveTextContent(
      "3",
    );
  });

  it("is a static image without data or interaction", () => {
    const { container } = render(<Day interactive={false} />);
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="chart-hit-area"]')).toBeNull();
    const { container: empty } = render(
      <RadialChart
        data={undefined as unknown as object[]}
        height={200}
        maxValue={10}
        series={undefined as unknown as []}
      >
        <RadialBar />
        <RadialDotBar />
        <RadialRingBar />
        <RadialScrubber />
      </RadialChart>,
    );
    expect(empty.querySelector('[data-slot="chart-hit-area"]')).toBeNull();
    expect(empty.querySelector("svg")).toHaveAttribute("height", "200");
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <Day loadingLabel="Loading steps" status="loading" />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading steps");
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<Day status="empty" />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Day onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("translates its strings", () => {
    render(
      <Day
        aria-label="Pasos"
        messages={{ radialKeyboardHint: "Flechas", total: "Suma" }}
      />,
    );
    expect(screen.getByRole("group", { name: "Pasos" })).toBeInTheDocument();
    expect(screen.getByText("Flechas")).toBeInTheDocument();
    expect(screen.getByText("Suma")).toBeInTheDocument();
  });

  it("throws when a layer is used outside the chart", () => {
    function Orphan() {
      useRadialChart();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(/RadialChart/);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Day />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
