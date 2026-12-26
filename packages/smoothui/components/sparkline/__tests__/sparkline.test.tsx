import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import LineSparklineDefault, {
  AreaSparkline,
  BarSparkline,
  LineSparkline,
  sparklineMessages,
  useSparklineHover,
} from "../index";
import { SPARKLINE_FALLBACK_WIDTH } from "../sparkline-resize";

/**
 * A ResizeObserver that hands its callback to the test, so the shared observer of the sparklines can be fed widths.
 * Installed before the component module creates its singleton.
 */
const resize = vi.hoisted(() => {
  const state = {
    callback: null as ResizeObserverCallback | null,
    observed: new Set<Element>(),
  };
  class CapturingResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      state.callback = callback;
    }
    observe(target: Element) {
      state.observed.add(target);
    }
    unobserve(target: Element) {
      state.observed.delete(target);
    }
    disconnect() {
      state.observed.clear();
    }
  }
  globalThis.ResizeObserver =
    CapturingResizeObserver as unknown as typeof ResizeObserver;
  return state;
});

interface Row {
  day: string;
  value: number | null;
}

const rows: Row[] = [
  { day: "Mon", value: 10 },
  { day: "Tue", value: 30 },
  { day: "Wed", value: 20 },
  { day: "Thu", value: 40 },
];

const reducedMotion = (matches: boolean) => {
  window.matchMedia = ((query: string) => ({
    addEventListener: () => undefined,
    addListener: () => undefined,
    dispatchEvent: () => false,
    matches: matches && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    removeEventListener: () => undefined,
    removeListener: () => undefined,
  })) as typeof window.matchMedia;
};

const svgOf = (el: HTMLElement) => el.querySelector("svg") as SVGSVGElement;

const pointerAt = (svg: SVGSVGElement, clientX: number) => {
  fireEvent.pointerMove(svg, { clientX, clientY: 4 });
};

afterEach(() => {
  reducedMotion(false);
});

describe("LineSparkline", () => {
  it("draws one line with an accessible group and no violations", async () => {
    const { container } = render(
      <LineSparkline aria-label="Revenue" data={rows} dataKey="value" />,
    );
    const group = screen.getByRole("group", { name: "Revenue" });
    expect(group).toHaveAttribute("data-chart", "line-sparkline");
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group).toHaveClass("w-full");
    const line = container.querySelector("[data-mark='line']");
    expect(line?.getAttribute("d")).toMatch(/^M/);
    expect(container.querySelector("[data-mark='area']")).toBeNull();
    expect(svgOf(group)).toHaveAttribute(
      "width",
      String(SPARKLINE_FALLBACK_WIDTH),
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("is the default export", () => {
    expect(LineSparklineDefault).toBe(LineSparkline);
  });

  it("moves the hovered point with the keyboard and announces it", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        onHoverChange={onHoverChange}
        valueFormat={{ currency: "USD", style: "currency" }}
        width={100}
      />,
    );
    const group = screen.getByRole("group");
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(group).toHaveAttribute("data-hovered-index", "0");
    expect(onHoverChange).toHaveBeenLastCalledWith(0, rows[0]);
    expect(screen.getByText(/Point 1 of 4: \$10/)).toBeInTheDocument();
    expect(container.querySelector("[data-part='crosshair']")).not.toBeNull();
    expect(container.querySelector("[data-part='highlight']")).not.toBeNull();
    const line = container.querySelector("[data-mark='line']");
    expect(line?.parentElement).toHaveAttribute("opacity", "0.5");

    fireEvent.keyDown(group, { key: "End" });
    expect(group).toHaveAttribute("data-hovered-index", "3");
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(group).toHaveAttribute("data-hovered-index", "2");
    // Unhandled keys do nothing.
    fireEvent.keyDown(group, { key: "a" });
    expect(group).toHaveAttribute("data-hovered-index", "2");
    fireEvent.keyDown(group, { key: "Escape" });
    expect(group).not.toHaveAttribute("data-hovered-index");
    expect(onHoverChange).toHaveBeenLastCalledWith(null, null);

    fireEvent.keyDown(group, { key: "Home" });
    fireEvent.blur(group);
    expect(group).not.toHaveAttribute("data-hovered-index");
  });

  it("follows the pointer to the nearest point", () => {
    render(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        padding={0}
        width={90}
      />,
    );
    const group = screen.getByRole("group");
    const svg = svgOf(group);
    // Points at x = 0, 30, 60, 90.
    pointerAt(svg, 64);
    expect(group).toHaveAttribute("data-hovered-index", "2");
    fireEvent.pointerDown(svg, { clientX: 1 });
    expect(group).toHaveAttribute("data-hovered-index", "0");
    fireEvent.pointerLeave(svg);
    expect(group).not.toHaveAttribute("data-hovered-index");
  });

  it("uses a function accessor, custom messages and a solid crosshair", () => {
    const { container } = render(
      <LineSparkline
        aria-label="Doubled"
        crosshair="solid"
        data={rows}
        dataKey={(d) => (d.value ?? 0) * 2}
        dot={false}
        hoverIndex={1}
        messages={{ point: (p, t, v) => `${p}/${t}=${v}` }}
      />,
    );
    expect(screen.getByText("2/4=60")).toBeInTheDocument();
    const guide = container.querySelector("[data-part='crosshair'] line");
    expect(guide).not.toHaveAttribute("stroke-dasharray");
    expect(
      container.querySelector("[data-part='crosshair'] circle"),
    ).toBeNull();
  });

  it("draws a gradient crosshair and no guide when crosshair is false", () => {
    const { container, rerender } = render(
      <LineSparkline
        aria-label="Revenue"
        crosshair="gradient"
        data={rows}
        dataKey="value"
        hoverIndex={0}
      />,
    );
    const guide = container.querySelector("[data-part='crosshair'] line");
    expect(guide?.getAttribute("stroke")).toMatch(/^url\(#.*-guide\)$/);
    rerender(
      <LineSparkline
        aria-label="Revenue"
        crosshair={false}
        data={rows}
        dataKey="value"
        hoverIndex={0}
      />,
    );
    expect(container.querySelector("[data-part='crosshair'] line")).toBeNull();
  });

  it("is controlled through hoverIndex and ignores out of range values", () => {
    const { rerender } = render(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        hoverIndex={9}
      />,
    );
    const group = screen.getByRole("group");
    expect(group).not.toHaveAttribute("data-hovered-index");
    rerender(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        hoverIndex={3}
        showHighlight={false}
      />,
    );
    expect(group).toHaveAttribute("data-hovered-index", "3");
    expect(document.querySelector("[data-part='highlight']")).toBeNull();
  });

  it("shows an end dot only while nothing is hovered", () => {
    const { container, rerender } = render(
      <LineSparkline aria-label="Revenue" data={rows} dataKey="value" endDot />,
    );
    expect(container.querySelectorAll("g[clip-path] circle")).toHaveLength(1);
    rerender(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        endDot
        hoverIndex={1}
      />,
    );
    expect(container.querySelectorAll("g[clip-path] circle")).toHaveLength(0);
  });

  it("announces a dash for a missing value", () => {
    render(
      <LineSparkline
        aria-label="Revenue"
        data={[...rows, { day: "Fri", value: null }]}
        dataKey="value"
        hoverIndex={4}
      />,
    );
    expect(screen.getByText("Point 5 of 5: –")).toBeInTheDocument();
  });

  it("renders as a static image when not interactive", () => {
    const { container } = render(
      <LineSparkline
        aria-label="Revenue"
        data={rows}
        dataKey="value"
        interactive={false}
      />,
    );
    const img = screen.getByRole("img", { name: "Revenue" });
    expect(img).not.toHaveAttribute("tabindex");
    fireEvent.keyDown(img, { key: "ArrowRight" });
    pointerAt(svgOf(img), 10);
    expect(img).not.toHaveAttribute("data-hovered-index");
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  it("handles empty, single-point and non-array data", () => {
    const { rerender } = render(
      <LineSparkline aria-label="Empty" data={[]} dataKey="value" />,
    );
    const group = screen.getByRole("group");
    expect(group).not.toHaveAttribute("tabindex");
    expect(group).not.toHaveAttribute("aria-describedby");
    fireEvent.keyDown(group, { key: "ArrowRight" });
    pointerAt(svgOf(group), 10);
    expect(group).not.toHaveAttribute("data-hovered-index");

    rerender(
      <LineSparkline
        aria-label="One"
        aria-describedby="sales-summary"
        data={[{ day: "Mon", value: 5 }]}
        dataKey="value"
        messages={{ keyboardHint: "Explore points with the arrow keys." }}
        width={50}
      />,
    );
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByText("Point 1 of 1: 5")).toBeInTheDocument();
    const hint = screen.getByText("Explore points with the arrow keys.");
    expect(group).toHaveAttribute(
      "aria-describedby",
      `sales-summary ${hint.id}`,
    );

    rerender(
      <LineSparkline
        aria-label="Broken"
        data={null as unknown as Row[]}
        dataKey="value"
      />,
    );
    expect(group).not.toHaveAttribute("tabindex");
  });

  it("snaps without animation and honours reduced motion", () => {
    reducedMotion(true);
    const { container } = render(
      <LineSparkline
        animate={false}
        aria-label="Revenue"
        curve="step"
        data={rows}
        dataKey="value"
        hoverIndex={2}
        hoverTransition={false}
        yDomain={[0, undefined]}
      />,
    );
    expect(container.querySelector("[data-part='reveal']")).not.toBeNull();
    expect(screen.getByRole("group")).toHaveAttribute(
      "data-hovered-index",
      "2",
    );
  });

  it("follows the width of its parent through the shared observer", () => {
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 200 } as DOMRect);
    const { unmount } = render(
      <LineSparkline aria-label="Revenue" data={rows} dataKey="value" />,
    );
    const group = screen.getByRole("group");
    expect(svgOf(group)).toHaveAttribute("width", "200");
    expect(resize.observed.has(group)).toBe(true);

    act(() => {
      resize.callback?.(
        [
          {
            contentRect: { width: 260 },
            target: group,
          } as unknown as ResizeObserverEntry,
        ],
        {} as ResizeObserver,
      );
    });
    expect(svgOf(group)).toHaveAttribute("width", "260");

    // Sub-pixel and zero widths are ignored.
    act(() => {
      resize.callback?.(
        [
          { contentRect: { width: 260.2 }, target: group },
          { contentRect: { width: 0 }, target: group },
        ] as unknown as ResizeObserverEntry[],
        {} as ResizeObserver,
      );
    });
    expect(svgOf(group)).toHaveAttribute("width", "260");

    unmount();
    expect(resize.observed.has(group)).toBe(false);
    rect.mockRestore();
  });
});

describe("AreaSparkline", () => {
  it("fills under the line with a gradient by default", () => {
    const { container } = render(
      <AreaSparkline aria-label="Visitors" data={rows} dataKey="value" />,
    );
    expect(screen.getByRole("group")).toHaveAttribute(
      "data-chart",
      "area-sparkline",
    );
    const area = container.querySelector("[data-mark='area']");
    expect(area?.getAttribute("fill")).toMatch(/^url\(#.*-fill\)$/);
    expect(container.querySelector("linearGradient")).not.toBeNull();
  });

  it("uses a flat fill when solid", () => {
    const { container } = render(
      <AreaSparkline
        aria-label="Visitors"
        color="chart-3"
        data={rows}
        dataKey="value"
        fill="solid"
        fillOpacity={0.5}
        inactiveOpacity={0.2}
        hoverIndex={0}
      />,
    );
    const area = container.querySelector("[data-mark='area']");
    expect(area?.getAttribute("fill")).not.toMatch(/^url/);
    expect(area?.parentElement).toHaveAttribute("opacity", "0.2");
  });
});

describe("BarSparkline", () => {
  it("draws bars that include zero and highlights the hovered one", () => {
    const signed = [
      { day: "Mon", value: 4 },
      { day: "Tue", value: -2 },
      { day: "Wed", value: 0 },
      { day: "Thu", value: null },
    ];
    const { container } = render(
      <BarSparkline
        aria-label="Net"
        barRadius={0}
        data={signed}
        dataKey="value"
        width={80}
      />,
    );
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("data-chart", "bar-sparkline");
    const bars = container.querySelector("[data-mark='bars']");
    // Three defined bars, square corners.
    expect(bars?.getAttribute("d")?.match(/M/g)).toHaveLength(3);
    expect(bars?.getAttribute("d")).toContain("h");

    fireEvent.keyDown(group, { key: "ArrowRight" });
    const active = container.querySelector("[data-mark='bar-active']");
    expect(active?.getAttribute("d")?.match(/M/g)).toHaveLength(1);
    expect(bars).toHaveAttribute("opacity", "0.4");
    expect(container.querySelector("[data-part='highlight']")).toBeNull();
    // Bars have no dot on the crosshair.
    expect(
      container.querySelector("[data-part='crosshair'] circle"),
    ).toBeNull();
  });

  it("rounds corners away from the baseline for positive and negative bars", () => {
    const { container } = render(
      <BarSparkline
        aria-label="Net"
        barRadius={3}
        data={[
          { day: "Mon", value: 5 },
          { day: "Tue", value: -5 },
        ]}
        dataKey="value"
        padding={{ bottom: 1, top: 1 }}
        showHighlight={false}
        hoverIndex={0}
        width={40}
      />,
    );
    const d = container.querySelector("[data-mark='bars']")?.getAttribute("d");
    expect(d?.match(/Q/g)).toHaveLength(4);
    expect(container.querySelector("[data-mark='bar-active']")).toBeNull();
  });

  it("widens a flat domain so equal values still draw", () => {
    const { container } = render(
      <BarSparkline
        aria-label="Flat"
        data={[{ v: 0 }, { v: 0 }]}
        dataKey="v"
        width={40}
      />,
    );
    expect(
      container.querySelector("[data-mark='bars']")?.getAttribute("d"),
    ).toMatch(/^M/);
  });
});

describe("useSparklineHover", () => {
  it("shares one hovered point across sparklines", () => {
    const { result } = renderHook(() => useSparklineHover<Row>());
    expect(result.current.isHovering).toBe(false);
    act(() => {
      result.current.sparklineProps.onHoverChange(2, rows[2]);
    });
    expect(result.current.index).toBe(2);
    expect(result.current.datum).toBe(rows[2]);
    expect(result.current.isHovering).toBe(true);
    expect(result.current.sparklineProps.hoverIndex).toBe(2);
  });
});

describe("sparklineMessages", () => {
  it("formats a point", () => {
    expect(sparklineMessages.point(3, 12, "$4,200")).toBe(
      "Point 3 of 12: $4,200",
    );
  });
});
