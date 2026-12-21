import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import {
  gaugeGradientColor,
  gaugeNotchFill,
  gaugeRadii,
  gaugeZoneAt,
} from "../gauge-dial";
import { Gauge } from "../index";

const ZONES = [
  { color: "positive" as const, from: 0, to: 60 },
  { color: "chart-3" as const, from: 60, to: 85 },
  { color: "negative" as const, from: 100, to: 85 },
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

const lit = (container: HTMLElement) =>
  container.querySelectorAll('[data-mark="notch"][data-lit="true"]');

describe("gauge helpers", () => {
  it("blends two roles and finds the zone at a position", () => {
    expect(gaugeGradientColor(["chart-1", "chart-5"], 2)).toBe(
      "color-mix(in oklab, var(--color-chart-5) 100%, var(--color-chart-1))",
    );
    expect(gaugeGradientColor(["chart-1", "chart-5"], -1)).toContain(" 0%");
    expect(gaugeZoneAt(undefined, 50)).toBeUndefined();
    expect(gaugeZoneAt(ZONES, 30)?.color).toBe("positive");
    expect(gaugeZoneAt(ZONES, 60)?.color).toBe("chart-3");
    expect(gaugeZoneAt(ZONES, 90)?.color).toBe("negative");
    expect(gaugeZoneAt(ZONES.slice(0, 1), 90)).toBeUndefined();
  });

  it("paints notches by zone, ramp, track ramp or flat paint", () => {
    const base = {
      activeGradient: ["chart-1", "chart-5"] as ["chart-1", "chart-5"],
      activePaint: "A",
      inactivePaint: "I",
      t: 0.5,
      useGradient: false,
    };
    expect(gaugeNotchFill({ ...base, isLit: true })).toBe("A");
    expect(
      gaugeNotchFill({ ...base, isLit: true, zoneColor: "positive" }),
    ).toBe("var(--color-success)");
    expect(
      gaugeNotchFill({ ...base, isLit: true, useGradient: true }),
    ).toContain("50%");
    expect(gaugeNotchFill({ ...base, isLit: false })).toBe("I");
    expect(
      gaugeNotchFill({
        ...base,
        inactiveGradient: ["muted", "foreground"],
        isLit: false,
        useGradient: true,
      }),
    ).toContain("foreground");
    expect(
      gaugeNotchFill({ ...base, isLit: false, useGradient: true }),
    ).toContain("chart-5");
    expect(
      gaugeNotchFill({
        ...base,
        inactiveFill: "muted",
        isLit: false,
        useGradient: true,
      }),
    ).toBe("I");
  });

  it("stacks the dial layers from the outside in", () => {
    const model = {
      arcStyle: "notches",
      arcThickness: 0.035,
      notchLengthPercent: 100,
      radius: 100,
    } as Parameters<typeof gaugeRadii>[0];
    const plain = gaugeRadii(model);
    expect(plain.trackOuter).toBe(100);
    expect(plain.trackInner).toBeCloseTo(68);
    expect(plain.innerLimit).toBe(plain.trackInner);
    const layered = gaugeRadii({
      ...model,
      progressRing: {},
      ruler: { labels: true, position: "outside" },
      zoneDisplay: "band",
      zones: ZONES,
    });
    expect(layered.trackOuter).toBeLessThan(plain.trackOuter - 20);
    expect(layered.zoneOuter).toBeGreaterThan(layered.ringRadius);
    const inside = gaugeRadii({
      ...model,
      arcStyle: "none",
      ruler: { labels: "ends" },
    });
    expect(inside.trackInner).toBe(inside.trackOuter);
    expect(inside.innerLimit).toBeLessThan(inside.rulerInsideOuter);
    expect(gaugeRadii({ ...model, arcStyle: "solid" }).trackInner).toBeCloseTo(
      93,
    );
  });
});

describe("Gauge", () => {
  it("is a meter that speaks its value and range", () => {
    render(
      <Gauge
        aria-label="CPU"
        locale="en-US"
        summary="CPU load over the last minute"
        value={72.4}
      />,
    );
    const meter = screen.getByRole("meter", { name: "CPU" });
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter).toHaveAttribute("aria-valuenow", "72.4");
    expect(meter).toHaveAttribute("aria-valuetext", "72%");
    expect(meter).toHaveAttribute("aria-describedby");
  });

  it("lights the share of notches that matches the value", () => {
    const { container, rerender } = render(<Gauge value={50} />);
    expect(container.querySelectorAll('[data-mark="notch"]')).toHaveLength(40);
    expect(lit(container)).toHaveLength(20);
    rerender(<Gauge totalNotches={10} value={150} />);
    expect(lit(container)).toHaveLength(10);
    rerender(<Gauge totalNotches={10} value={Number.NaN} />);
    expect(lit(container)).toHaveLength(0);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "0");
  });

  it("writes the centre value with prefix, suffix, locale and currency", () => {
    const { container, rerender } = render(
      <Gauge
        centerValue={1234.5}
        defaultLabel="Revenue"
        locale="de-DE"
        prefix="~"
        suffix=" net"
        value={40}
        valueFormat={{ currency: "EUR", style: "currency" }}
      />,
    );
    const label = container.querySelector('[data-slot="gauge-label"]');
    expect(label).toHaveTextContent(/~1\.234,50\s€ net/u);
    expect(label).toHaveTextContent("Revenue");
    expect(screen.getByRole("meter")).toHaveAttribute("data-value", "1234.5");
    rerender(
      <Gauge
        centerValue={42}
        formatOptions={{ style: "percent" }}
        locale="en-US"
        value={42}
      />,
    );
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "42%");
    expect(
      container.querySelector('[data-slot="gauge-label"]'),
    ).toHaveTextContent("Total");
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
    const { container } = render(<Gauge centerValue={64} value={64} />);
    expect(
      container.querySelector('[data-slot="chart-center-stat-value"]'),
    ).toHaveAttribute("data-fit", "full");
  });

  it("draws a ruler, a needle, zones, a sector, a ring, dots, glow and a disc", () => {
    const { container } = render(
      <Gauge
        centerDisc={{ fill: "muted", radius: 0.05 }}
        dots={{ fadeInward: false, rings: 3 }}
        glow
        needle={{ pivot: true, tip: "outer", variant: "triangle" }}
        progressRing
        ruler={{ labels: true, majorEvery: 5, ticks: 10 }}
        sector={{ gradient: "radial", innerRadius: 0.2, pattern: "dots" }}
        value={60}
        zones={ZONES}
      />,
    );
    expect(container.querySelectorAll('[data-mark="ruler-tick"]')).toHaveLength(
      11,
    );
    expect(
      Array.from(container.querySelectorAll('[data-mark="ruler-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["0", "50", "100"]);
    const needle = container.querySelector('[data-mark="needle"]');
    expect(needle?.querySelector("polygon")).not.toBeNull();
    expect(needle?.querySelector("circle")).not.toBeNull();
    // 135° + 90° start, 60% of a 270° sweep.
    expect(Number(needle?.getAttribute("data-angle"))).toBeCloseTo(387);
    expect(container.querySelectorAll('[data-mark="zone"]')).toHaveLength(3);
    expect(
      container.querySelectorAll('[data-mark="sector"] path'),
    ).toHaveLength(2);
    expect(
      container.querySelector('[data-mark="progress-ring"]'),
    ).not.toBeNull();
    expect(
      container.querySelectorAll('[data-mark="gauge-dot"]').length,
    ).toBeGreaterThan(10);
    expect(container.querySelector("filter feGaussianBlur")).not.toBeNull();
    expect(
      container.querySelector('[data-mark="center-disc"]'),
    ).toHaveAttribute("fill", expect.stringContaining("muted"));
  });

  it("draws every needle variant and tip", () => {
    const { container, rerender } = render(<Gauge needle value={30} />);
    expect(
      container.querySelector('[data-mark="needle"] linearGradient'),
    ).not.toBeNull();
    rerender(<Gauge needle="line" value={30} />);
    expect(
      container.querySelector('[data-mark="needle"] line'),
    ).toHaveAttribute("stroke-width", "2.5");
    rerender(
      <Gauge
        needle={{ length: 2, tip: "edge", variant: "polygon" }}
        value={30}
      />,
    );
    const points = container
      .querySelector('[data-mark="needle"] polygon')
      ?.getAttribute("points")
      ?.split(" ");
    expect(points).toHaveLength(4);
  });

  it("draws a conic sector, end labels and an outside ruler without highlight", () => {
    const { container } = render(
      <Gauge
        arcStyle="none"
        ruler={{
          color: "muted",
          highlightActive: false,
          labels: {
            color: "muted",
            format: (v) => `${v}°`,
            max: 40,
            min: -10,
            show: "ends",
          },
          position: "outside",
          ticks: 4,
        }}
        sector
        value={50}
      />,
    );
    expect(container.querySelector('[data-mark="notch"]')).toBeNull();
    expect(
      container.querySelectorAll('[data-mark="sector"] path').length,
    ).toBeGreaterThanOrEqual(8);
    expect(
      Array.from(container.querySelectorAll('[data-mark="ruler-label"]')).map(
        (t) => t.textContent,
      ),
    ).toEqual(["-10°", "40°"]);
    expect(
      container.querySelectorAll(
        '[data-mark="ruler-tick"][stroke-opacity="0.9"]',
      ),
    ).toHaveLength(0);
    const { container: empty } = render(<Gauge sector value={0} />);
    expect(empty.querySelector('[data-mark="sector"]')).toBeNull();
  });

  it("draws a solid arc with zones, gradient, custom fill and glow", () => {
    const { container, rerender } = render(
      <Gauge arcStyle="solid" value={70} zoneDisplay="fill" zones={ZONES} />,
    );
    expect(container.querySelector('[data-mark="solid-track"]')).not.toBeNull();
    expect(container.querySelector('[data-mark="solid-fill"]')).toHaveAttribute(
      "stroke",
      "var(--color-chart-3)",
    );
    expect(container.querySelector('[data-mark="zone"]')).toBeNull();
    rerender(
      <Gauge
        arcStyle="solid"
        glow={{ blur: 2, intensity: 0.5 }}
        useGradient
        value={70}
      />,
    );
    expect(container.querySelector('[data-mark="solid-fill"]')).toHaveAttribute(
      "stroke",
      expect.stringMatching(/solid-gradient\)$/),
    );
    expect(
      container.querySelector('[data-mark="solid-track"]'),
    ).toHaveAttribute("stroke", expect.stringMatching(/solid-gradient\)$/));
    rerender(
      <Gauge
        activeFill="chart-3"
        arcStyle="solid"
        fill="url(#own)"
        inactiveFill="muted"
        progressRing={{ color: "chart-2" }}
        value={70}
      />,
    );
    expect(container.querySelector('[data-mark="solid-fill"]')).toHaveAttribute(
      "stroke",
      "url(#own)",
    );
    rerender(<Gauge arcStyle="solid" glow progressRing value={0} />);
    expect(container.querySelector('[data-mark="solid-fill"]')).toBeNull();
    expect(container.querySelector('[data-mark="progress-ring"]')).toBeNull();
  });

  it("paints notches with zones, gradients, patterns, dither and uniform shapes", () => {
    const { container, rerender } = render(
      <Gauge totalNotches={20} value={95} zoneDisplay="both" zones={ZONES} />,
    );
    const notches = lit(container);
    expect(notches[0]).toHaveAttribute("fill", "var(--color-success)");
    expect(notches[18]).toHaveAttribute("fill", "var(--color-destructive)");
    expect(container.querySelectorAll('[data-mark="zone"]')).toHaveLength(3);
    rerender(
      <Gauge
        activePattern="grid"
        inactivePattern="dots"
        notchCornerRadius={2}
        totalNotches={10}
        uniformWidth
        value={50}
      />,
    );
    expect(lit(container)[0]).toHaveAttribute(
      "fill",
      expect.stringMatching(/active-pattern\)$/),
    );
    expect(lit(container)[0].querySelector("rect")).not.toBeNull();
    expect(
      container.querySelector('[data-mark="notch"][data-lit="false"]'),
    ).toHaveAttribute("fill", expect.stringMatching(/inactive-pattern\)$/));
    rerender(<Gauge dither glow totalNotches={10} value={50} />);
    expect(lit(container)[0]).toHaveAttribute(
      "fill",
      expect.stringMatching(/-dither\)$/),
    );
    expect(
      container.querySelector('[data-slot="polar-dither-pattern"]'),
    ).not.toBeNull();
    rerender(
      <Gauge
        inactiveGradient={["muted", "foreground"]}
        totalNotches={10}
        useGradient
        value={50}
      />,
    );
    expect(lit(container)[0].getAttribute("fill")).toContain("color-mix");
  });

  it("draws a linear track with zones, labels and paints", () => {
    const { container, rerender } = render(
      <Gauge
        centerValue={30}
        labelAlign="end"
        orientation="linear"
        totalNotches={10}
        value={30}
        zones={ZONES}
      />,
    );
    expect(container.querySelectorAll('[data-mark="notch"]')).toHaveLength(10);
    expect(lit(container)).toHaveLength(3);
    expect(lit(container)[0].querySelector("rect")).not.toBeNull();
    expect(container.querySelectorAll('[data-mark="zone"]')).toHaveLength(3);
    const meter = screen.getByRole("meter");
    const before = (node: Element | null, other: Element | null) =>
      Boolean(
        node &&
        other &&
        // biome-ignore lint/suspicious/noBitwiseOperators: compareDocumentPosition returns a bitmask.
        node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    expect(
      before(
        container.querySelector('[data-slot="gauge-label"]'),
        container.querySelector("svg"),
      ),
    ).toBe(true);
    rerender(
      <Gauge
        activePattern="dots"
        centerValue={30}
        inactiveFill="muted"
        inactivePattern="grid"
        labelAlign="center"
        labelPlacement="right"
        orientation="linear"
        totalNotches={10}
        uniformWidth={false}
        value={30}
        zoneDisplay="fill"
        zones={ZONES}
      />,
    );
    expect(lit(container)[0]).toHaveAttribute("fill", "var(--color-success)");
    expect(lit(container)[0].querySelector("polygon")).not.toBeNull();
    expect(container.querySelector('[data-mark="zone"]')).toBeNull();
    expect(
      before(
        container.querySelector("svg"),
        container.querySelector('[data-slot="gauge-label"]'),
      ),
    ).toBe(true);
    expect(meter.className).toContain("flex-row");
    rerender(
      <Gauge
        dither
        labelPlacement="bottom"
        orientation="linear"
        totalNotches={10}
        value={60}
      />,
    );
    expect(lit(container)[0]).toHaveAttribute(
      "fill",
      expect.stringMatching(/-dither\)$/),
    );
    rerender(
      <Gauge
        activeFill="chart-2"
        inactiveFill="muted"
        orientation="linear"
        totalNotches={10}
        value={60}
      />,
    );
    expect(lit(container)[0]).toHaveAttribute("fill", "var(--color-chart-2)");
    expect(container.querySelector('[data-slot="gauge-label"]')).toBeNull();
  });

  it("follows a fixed size and translates its name", () => {
    const { container } = render(
      <Gauge
        height={120}
        messages={{ gauge: "Indicador" }}
        value={10}
        width={200}
      />,
    );
    expect(screen.getByRole("meter", { name: "Indicador" })).toHaveStyle({
      width: "200px",
    });
    expect(container.querySelector("svg")).toHaveAttribute("height", "120");
  });

  it("shows the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <Gauge loadingLabel="Loading CPU" status="loading" value={10} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading CPU");
    rerender(<Gauge orientation="linear" status="empty" value={10} />);
    expect(screen.getByRole("status")).toHaveTextContent("No data to show");
    rerender(<Gauge onRetry={onRetry} status="error" value={10} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders at rest under reduced motion", () => {
    const { container, rerender } = render(
      <Gauge totalNotches={10} value={80} />,
    );
    expect(lit(container)).toHaveLength(8);
    rerender(<Gauge totalNotches={10} value={20} />);
    expect(lit(container)).toHaveLength(2);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Gauge centerValue={64} needle ruler={{ labels: true }} value={64} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
