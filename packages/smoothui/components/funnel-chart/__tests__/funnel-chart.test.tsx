import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import FunnelChart, { type FunnelStage, funnelShares } from "../index";

const noop = () => undefined;
const CURVE = /C/;

const DATA: FunnelStage[] = [
  { label: "Visits", value: 1000 },
  { label: "Sign-ups", value: 500 },
  { label: "Purchases", value: 125 },
];

function mockReducedMotion(reduce: boolean) {
  const original = window.matchMedia;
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
  return () => {
    window.matchMedia = original;
  };
}

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

const stages = (container: HTMLElement) =>
  container.querySelectorAll('[data-mark="stage"]');
const halos = (container: HTMLElement) =>
  container.querySelectorAll('[data-mark="stage-halo"]');
const live = (container: HTMLElement) =>
  container.querySelector('[data-slot="chart-live-region"]')?.textContent ?? "";
const group = () => screen.getByRole("group");

describe("funnelShares", () => {
  it("returns each stage as a share of the first", () => {
    expect(funnelShares(DATA)).toEqual([1, 0.5, 0.125]);
  });

  it("returns zeros when the first stage is zero or missing", () => {
    expect(funnelShares([{ value: 0 }, { value: 5 }])).toEqual([0, 0]);
    expect(funnelShares([])).toEqual([]);
  });
});

describe("FunnelChart", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <FunnelChart aria-label="Checkout funnel" data={DATA} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("draws one solid stage and halo rings per stage", () => {
    const { container } = render(<FunnelChart data={DATA} layers={3} />);
    expect(stages(container)).toHaveLength(3);
    expect(halos(container)).toHaveLength(6);
    const [first] = stages(container);
    expect(first).toHaveAttribute("data-value", "1000");
    expect(first).toHaveAttribute("data-percent", "100");
    expect(stages(container)[2]).toHaveAttribute("data-percent", "12.5");
    expect(container.querySelector('[data-chart="funnel-chart"]')).toBeTruthy();
  });

  it("keeps one ring when layers is below one", () => {
    const { container } = render(<FunnelChart data={DATA} layers={0} />);
    expect(stages(container)).toHaveLength(3);
    expect(halos(container)).toHaveLength(0);
  });

  it("shows percentages, formatted values and names", () => {
    render(<FunnelChart data={DATA} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("1,000")).toBeInTheDocument();
    expect(screen.getByText("Purchases")).toBeInTheDocument();
  });

  it("uses displayValue, formatPercentage and formatValue", () => {
    render(
      <FunnelChart
        data={[
          { displayValue: "1k", label: "A", value: 1000 },
          { label: "B", value: 250 },
        ]}
        formatPercentage={(p) => `${p.toFixed(1)} pct`}
        formatValue={(v) => `${v} units`}
      />,
    );
    expect(screen.getByText("1k")).toBeInTheDocument();
    expect(screen.getByText("250 units")).toBeInTheDocument();
    expect(screen.getByText("25.0 pct")).toBeInTheDocument();
  });

  it("hides labels, values and percentages on request", () => {
    render(
      <FunnelChart
        data={DATA}
        showLabels={false}
        showPercentage={false}
        showValues={false}
      />,
    );
    expect(screen.queryByText("Visits")).toBeNull();
    expect(screen.queryByText("100%")).toBeNull();
    expect(screen.queryByText("1,000")).toBeNull();
  });

  it("shows only names, or only values, in the spread band", () => {
    const { rerender } = render(
      <FunnelChart data={DATA} showPercentage={false} showValues={false} />,
    );
    expect(screen.getByText("Visits")).toBeInTheDocument();
    expect(screen.queryByText("1,000")).toBeNull();
    rerender(
      <FunnelChart data={DATA} showLabels={false} showPercentage={false} />,
    );
    expect(screen.getByText("1,000")).toBeInTheDocument();
    expect(screen.queryByText("Visits")).toBeNull();
  });

  it("walks the stages with the arrow keys and announces each", () => {
    const { container } = render(<FunnelChart data={DATA} />);
    expect(group()).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(group(), { key: "ArrowRight" });
    expect(live(container)).toBe("Visits: 1,000, 100% of the first stage");
    expect(
      container.querySelector('[data-slot="funnel-active-stage"]'),
    ).toBeTruthy();
    fireEvent.keyDown(group(), { key: "ArrowRight" });
    expect(live(container)).toBe("Sign-ups: 500, 50% of the first stage");
    fireEvent.keyDown(group(), { key: "End" });
    expect(live(container)).toContain("Purchases");
    fireEvent.keyDown(group(), { key: "ArrowLeft" });
    expect(live(container)).toContain("Sign-ups");
    fireEvent.keyDown(group(), { key: "Home" });
    expect(live(container)).toContain("Visits");
    fireEvent.keyDown(group(), { key: "a" });
    expect(live(container)).toContain("Visits");
    fireEvent.keyDown(group(), { key: "Escape" });
    expect(live(container)).toBe("");
  });

  it("uses up and down in a vertical funnel and clears on blur", () => {
    const { container } = render(
      <FunnelChart data={DATA} orientation="vertical" />,
    );
    fireEvent.keyDown(group(), { key: "ArrowUp" });
    expect(live(container)).toContain("Purchases");
    fireEvent.keyDown(group(), { key: "ArrowRight" });
    expect(live(container)).toContain("Purchases");
    fireEvent.blur(group());
    expect(live(container)).toBe("");
  });

  it("activates a stage on pointer enter and clears on leave", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <FunnelChart data={DATA} onHoverChange={onHoverChange} />,
    );
    const stageGroups = container.querySelectorAll(
      '[data-slot="funnel-stage"]',
    );
    fireEvent.pointerEnter(stageGroups[1]);
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    expect(live(container)).toContain("Sign-ups");
    const root = stageGroups[1].parentElement as Element;
    fireEvent.pointerOut(root, { pointerType: "touch" });
    expect(live(container)).toContain("Sign-ups");
    fireEvent.pointerCancel(root, { pointerType: "touch" });
    expect(live(container)).toBe("");
    fireEvent.pointerEnter(stageGroups[1]);
    fireEvent.pointerLeave(root);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    expect(live(container)).toBe("");
  });

  it("follows a controlled hoveredIndex", () => {
    const onHoverChange = vi.fn();
    const { container, rerender } = render(
      <FunnelChart
        data={DATA}
        hoveredIndex={2}
        onHoverChange={onHoverChange}
      />,
    );
    expect(live(container)).toContain("Purchases");
    fireEvent.keyDown(group(), { key: "Home" });
    expect(onHoverChange).toHaveBeenCalledWith(0);
    expect(live(container)).toContain("Purchases");
    rerender(<FunnelChart data={DATA} hoveredIndex={null} />);
    expect(live(container)).toBe("");
  });

  it("renders a static image when not interactive", () => {
    const { container } = render(
      <FunnelChart data={DATA} interactive={false} />,
    );
    const img = screen.getByRole("img");
    expect(img).not.toHaveAttribute("tabindex");
    expect(
      container.querySelector('[data-slot="chart-live-region"]'),
    ).toBeNull();
  });

  it("takes no focus stop without stages", () => {
    const { container } = render(<FunnelChart data={[]} />);
    expect(group()).not.toHaveAttribute("tabindex");
    expect(stages(container)).toHaveLength(0);
  });

  it("renders the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <FunnelChart
        data={DATA}
        loadingLabel="Loading funnel"
        status="loading"
      />,
    );
    expect(screen.getByText("Loading funnel")).toBeInTheDocument();
    rerender(<FunnelChart data={DATA} status="empty" />);
    expect(screen.getByText("No data to show")).toBeInTheDocument();
    rerender(<FunnelChart data={DATA} onRetry={onRetry} status="error" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The chart could not load",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("draws grid bands and dashed lines", () => {
    const { container, rerender } = render(<FunnelChart data={DATA} grid />);
    const gridLayer = () =>
      container.querySelector('[data-slot="funnel-grid"]') as Element;
    expect(gridLayer().querySelectorAll("rect")).toHaveLength(2);
    expect(gridLayer().querySelectorAll("line")).toHaveLength(2);
    rerender(
      <FunnelChart
        data={DATA}
        grid={{
          bands: false,
          lineColor: "chart-2",
          lineOpacity: 0.5,
          lineWidth: 2,
        }}
        orientation="vertical"
      />,
    );
    expect(gridLayer().querySelectorAll("rect")).toHaveLength(0);
    const line = gridLayer().querySelector("line") as Element;
    expect(line).toHaveAttribute("stroke-opacity", "0.5");
    expect(line).toHaveAttribute("stroke-width", "2");
    rerender(
      <FunnelChart
        data={DATA}
        grid={{ bandColor: "chart-3", lines: false }}
        orientation="vertical"
      />,
    );
    expect(gridLayer().querySelectorAll("line")).toHaveLength(0);
    expect(gridLayer().querySelectorAll("rect")).toHaveLength(2);
    rerender(<FunnelChart data={DATA} grid={false} />);
    expect(container.querySelector('[data-slot="funnel-grid"]')).toBeNull();
  });

  it("paints gradients, patterns and custom fills", () => {
    const { container } = render(
      <FunnelChart
        data={[
          { gradient: ["chart-1", "chart-2"], label: "A", value: 10 },
          { label: "B", pattern: "dots", value: 6 },
          { fill: "url(#dither)", label: "C", value: 3 },
        ]}
        pattern="diagonal-up"
      />,
    );
    expect(container.querySelectorAll("linearGradient")).toHaveLength(1);
    const [a, , c] = Array.from(stages(container));
    expect(a.getAttribute("fill")).toMatch(/^url\(#.*-gradient-0\)$/);
    expect(c).toHaveAttribute("fill", "url(#dither)");
    const cHalo = container
      .querySelectorAll('[data-slot="funnel-stage"]')[2]
      .querySelector('[data-mark="stage-halo"]');
    expect(cHalo).toHaveAttribute("fill-rule", "evenodd");
  });

  it("applies the chart fill to every stage", () => {
    const { container } = render(
      <FunnelChart data={DATA} fill="url(#all)" layers={1} />,
    );
    for (const stage of Array.from(stages(container))) {
      expect(stage).toHaveAttribute("fill", "url(#all)");
    }
  });

  it("draws straight edges without curves", () => {
    const { container } = render(<FunnelChart data={DATA} edges="straight" />);
    expect(stages(container)[0].getAttribute("d")).not.toMatch(CURVE);
    const curved = render(<FunnelChart data={DATA} />);
    expect(stages(curved.container)[0].getAttribute("d")).toMatch(CURVE);
  });

  it.each([
    ["horizontal", "center", undefined],
    ["horizontal", "start", "horizontal"],
    ["vertical", "center", undefined],
    ["vertical", "start", "vertical"],
    ["vertical", "end", undefined],
  ] as const)(
    "groups labels for a %s funnel aligned %s",
    (orientation, labelAlign, labelOrientation) => {
      render(
        <FunnelChart
          data={DATA}
          labelAlign={labelAlign}
          labelLayout="grouped"
          labelOrientation={labelOrientation}
          orientation={orientation}
        />,
      );
      expect(screen.getByText("Visits")).toBeInTheDocument();
      expect(screen.getByText("100%")).toBeInTheDocument();
      expect(screen.getByText("1,000")).toBeInTheDocument();
    },
  );

  it("spreads names and figures beside a vertical funnel", () => {
    render(
      <FunnelChart
        data={DATA}
        margin={{ bottom: 0, left: 0, right: 0, top: 0 }}
        orientation="vertical"
      />,
    );
    expect(screen.getByText("Visits")).toBeInTheDocument();
    expect(screen.getByText("13%")).toBeInTheDocument();
  });

  it("lays out a vertical funnel without names or figures", () => {
    const { container } = render(
      <FunnelChart
        data={DATA}
        orientation="vertical"
        showLabels={false}
        showPercentage={false}
        showValues={false}
      />,
    );
    expect(stages(container)).toHaveLength(3);
  });

  it("uses a fixed height over the aspect ratio", () => {
    const { container } = render(<FunnelChart data={DATA} height={180} />);
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg).toHaveAttribute("height", "180");
  });

  it("gives zero-valued stages a minimum thickness", () => {
    const { container } = render(
      <FunnelChart
        data={[
          { label: "A", value: 0 },
          { label: "B", value: 0 },
        ]}
      />,
    );
    expect(stages(container)).toHaveLength(2);
    expect(stages(container)[0]).toHaveAttribute("data-percent", "0");
  });

  it("renders at rest under reduced motion and without animation", () => {
    restore = mockReducedMotion(true);
    const { container } = render(<FunnelChart data={DATA} />);
    expect(stages(container)).toHaveLength(3);
    const still = render(<FunnelChart animate={false} data={DATA} />);
    expect(stages(still.container)).toHaveLength(3);
  });

  it("replaces strings through messages", () => {
    const { container } = render(
      <FunnelChart
        data={DATA}
        messages={{
          chart: "Embudo",
          funnelKeyboardHint: "Usa las flechas",
          funnelStage: (label, value, percent) =>
            `${label} ${value} ${percent}`,
        }}
      />,
    );
    expect(group()).toHaveAccessibleName("Embudo");
    expect(screen.getByText("Usa las flechas")).toBeInTheDocument();
    fireEvent.keyDown(group(), { key: "ArrowRight" });
    expect(live(container)).toBe("Visits 1,000 100%");
  });

  it("describes the plot with the summary", () => {
    render(<FunnelChart data={DATA} summary="Most visitors drop out." />);
    expect(group()).toHaveAccessibleDescription(
      expect.stringContaining("Most visitors drop out."),
    );
  });
});
