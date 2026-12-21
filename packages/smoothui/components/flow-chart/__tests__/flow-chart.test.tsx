import {
  type ChartMessagesInput,
  ChartMessagesProvider,
  withChartRole,
} from "@repo/smoothui/components/chart";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  estimateLabelWidth,
  FlowChartFrame,
  type FlowChartFrameProps,
  flowChartMessages,
  splitFlowChildren,
  useFlowChartMessages,
  useFlowTooltipClassName,
  useRetained,
} from "../index";

const Before = withChartRole(() => <p>before</p>, { layer: "html-before" });
const After = withChartRole(() => <p>after</p>, { layer: "html-after" });
const SvgPart = withChartRole(() => <g />, { layer: "svg" });
const Plain = () => <g />;

function renderFrame(overrides: Partial<FlowChartFrameProps> = {}) {
  const onOverlay = vi.fn();
  const props: FlowChartFrameProps = {
    announcement: "",
    containerRef: { current: null },
    hasItems: true,
    height: 120,
    interactive: true,
    keyboardHint: "Use the arrow keys",
    name: "funnel",
    onOverlay,
    sizeStyle: { height: 120 },
    skeleton: "block",
    status: "ready",
    svg: <circle cx={1} cy={1} data-testid="mark" r={1} />,
    width: 200,
    ...overrides,
  };
  const utils = render(<FlowChartFrame {...props} />);
  return { ...utils, onOverlay };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("splitFlowChildren", () => {
  it("sorts children by the layer they declare", () => {
    const { before, after, svg, elements } = splitFlowChildren(
      <>
        <Before />
        <SvgPart />
        <Plain />
        <After />
        {null}
        text
      </>,
    );
    expect(elements).toHaveLength(4);
    expect(before).toHaveLength(1);
    expect(after).toHaveLength(1);
    // A child without a role is drawn in the SVG layer.
    expect(svg).toHaveLength(2);
  });
});

describe("FlowChartFrame", () => {
  it("renders an interactive, focusable group with hint and live region", async () => {
    const onPlotKeyDown = vi.fn();
    const onPlotBlur = vi.fn();
    const { container, onOverlay } = renderFrame({
      announcement: "Leads: 6,800",
      "aria-label": "Sales funnel",
      onPlotBlur,
      onPlotKeyDown,
      summary: "Four stages",
    });
    const group = screen.getByRole("group", { name: "Sales funnel" });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group).toHaveAttribute("aria-roledescription", "Chart");
    const describedBy = group.getAttribute("aria-describedby") ?? "";
    expect(describedBy.split(" ")).toHaveLength(2);
    expect(screen.getByText("Use the arrow keys")).toHaveClass("sr-only");
    expect(screen.getByText("Leads: 6,800")).toBeInTheDocument();
    expect(screen.getByTestId("mark")).toBeInTheDocument();
    expect(container.querySelector("[data-chart='funnel']")).toHaveAttribute(
      "data-status",
      "ready",
    );
    expect(onOverlay).toHaveBeenCalledWith(expect.any(HTMLDivElement));

    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(onPlotKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.blur(group);
    expect(onPlotBlur).toHaveBeenCalledTimes(1);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("takes no tab stop when there is nothing to explore", () => {
    renderFrame({ hasItems: false });
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex");
  });

  it("renders a static image when not interactive", () => {
    const onPlotKeyDown = vi.fn();
    renderFrame({ interactive: false, onPlotKeyDown });
    const img = screen.getByRole("img", { name: "Chart" });
    expect(img).not.toHaveAttribute("aria-describedby");
    expect(img).not.toHaveAttribute("tabindex");
    expect(screen.queryByText("Use the arrow keys")).toBeNull();
    fireEvent.keyDown(img, { key: "ArrowRight" });
    expect(onPlotKeyDown).not.toHaveBeenCalled();
  });

  it("renders before, after and html layers", () => {
    renderFrame({
      after: <p>legend after</p>,
      before: <p>legend before</p>,
      html: <span>label</span>,
    });
    expect(screen.getByText("legend before")).toBeInTheDocument();
    expect(screen.getByText("legend after")).toBeInTheDocument();
    expect(screen.getByText("label")).toBeInTheDocument();
  });

  it("shows the loading state with a custom label", () => {
    renderFrame({ loadingLabel: "Loading funnel", status: "loading" });
    expect(screen.getByRole("status")).toHaveTextContent("Loading funnel");
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("shows the empty state", () => {
    renderFrame({ status: "empty" });
    expect(screen.getByRole("status")).toHaveTextContent(/no data/i);
  });

  it("shows the error state with a retry button", () => {
    const onRetry = vi.fn();
    renderFrame({ onRetry, status: "error" });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("useFlowTooltipClassName", () => {
  it("merges consumer classes over the floating surface", () => {
    const { result } = renderHook(() => useFlowTooltipClassName("min-w-48"));
    expect(result.current).toContain("overlay-surface");
    expect(result.current).toContain("min-w-48");
    expect(result.current).not.toContain("min-w-36");
  });
});

describe("useRetained", () => {
  it("keeps the last value for the grace period, then clears it", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }: { value: string | null }) => useRetained(value, 100),
      { initialProps: { value: "a" as string | null } },
    );
    expect(result.current).toBe("a");
    rerender({ value: "b" });
    expect(result.current).toBe("b");
    rerender({ value: null });
    expect(result.current).toBe("b");
    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(result.current).toBe("b");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBeNull();
  });

  it("clears immediately with no delay", () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: number | null }) => useRetained(value, 0),
      { initialProps: { value: 1 as number | null } },
    );
    expect(result.current).toBe(1);
    rerender({ value: null });
    expect(result.current).toBeNull();
  });
});

describe("estimateLabelWidth", () => {
  it("estimates text-xs widths without layout", () => {
    expect(estimateLabelWidth("")).toBe(0);
    expect(estimateLabelWidth("abc")).toBe(20);
    expect(estimateLabelWidth("Organic search")).toBe(Math.ceil(14 * 6.6));
  });
});

describe("flow chart messages", () => {
  it("formats every default string", () => {
    expect(flowChartMessages.funnelStage("Leads", "6,800", "55%")).toBe(
      "Leads: 6,800, 55% of the first stage",
    );
    expect(flowChartMessages.heatmapCell("12 Mar", "14", "level 3 of 4")).toBe(
      "12 Mar: 14, level 3 of 4",
    );
    expect(flowChartMessages.heatmapLevel(0, 4)).toBe("no activity");
    expect(flowChartMessages.heatmapLevel(3, 4)).toBe("level 3 of 4");
    expect(flowChartMessages.heatmapQuarter(2)).toBe("Q2");
    expect(flowChartMessages.sankeyLink("Search", "Home", "400")).toBe(
      "Search to Home: 400",
    );
    expect(flowChartMessages.sankeyNode("Home", "1,200", 1, 1)).toBe(
      "Home: 1,200, 1 incoming flow, 1 outgoing flow",
    );
    expect(flowChartMessages.sankeyNode("Home", "1,200", 3, 2)).toBe(
      "Home: 1,200, 3 incoming flows, 2 outgoing flows",
    );
  });

  it("returns the defaults without a provider", () => {
    const { result } = renderHook(() => useFlowChartMessages());
    expect(result.current.heatmapLess).toBe("Less");
  });

  it("lets a root override any string through its messages", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ChartMessagesProvider
        // Family strings ride the root provider untyped; the family hook picks them up.
        messages={
          {
            heatmapLess: "Menos",
            // Wrong type: ignored, the default stays.
            heatmapMore: 3,
            sankeyLink: (s: string, t: string) => `${s} -> ${t}`,
          } as unknown as ChartMessagesInput
        }
      >
        {children}
      </ChartMessagesProvider>
    );
    const { result } = renderHook(() => useFlowChartMessages(), { wrapper });
    expect(result.current.heatmapLess).toBe("Menos");
    expect(result.current.heatmapMore).toBe("More");
    expect(result.current.sankeyLink("A", "B", "1")).toBe("A -> B");
  });
});
