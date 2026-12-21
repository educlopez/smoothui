import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Canvas2DMock,
  installCanvas2DMock,
  runFramesFor as runFrames,
  uninstallCanvas2DMock,
} from "../../../test-utils/canvas-2d";
import LineChart from "../../line-chart";
import ParticleLineDefault, {
  PARTICLE_LINE_TRANSITIONS,
  ParticleLine,
  type ParticleLineProps,
} from "../index";

interface Row {
  month: string;
  value: number;
}

const rowsA: Row[] = [
  { month: "Jan", value: 10 },
  { month: "Feb", value: 30 },
  { month: "Mar", value: 20 },
  { month: "Apr", value: 40 },
];
const rowsB: Row[] = rowsA.map((r, i) => ({ ...r, value: 50 - i * 7 }));

type ChartProps = Partial<ComponentProps<typeof LineChart>>;

function Subject({
  data = rowsA,
  chart,
  ...props
}: Partial<ParticleLineProps> & { data?: Row[]; chart?: ChartProps }) {
  return (
    <LineChart aria-label="Revenue" data={data} {...chart}>
      <ParticleLine dataKey="value" {...props} />
    </LineChart>
  );
}

const PATH_LENGTH = 40;
/** Frames of 40 ms keep the particle loops quick while still crossing every phase. */
const runFramesFor = (
  ms: number,
  options: { maxFrames?: number; stepMs?: number } = {},
) => runFrames(ms, { stepMs: 40, ...options });

const svgProto = SVGElement.prototype as unknown as Record<string, unknown>;

/** jsdom cannot measure SVG paths; give every path a straight, measurable shape. */
function installPathMeasure() {
  svgProto.getTotalLength = () => PATH_LENGTH;
  svgProto.getPointAtLength = (at: number) => ({ x: at * 15, y: 60 - at });
}

function removePathMeasure() {
  svgProto.getTotalLength = undefined;
  svgProto.getPointAtLength = undefined;
}

class Path2DStub {
  readonly d: string;
  constructor(d: string) {
    this.d = d;
  }
}

const phaseOf = (container: HTMLElement) =>
  container
    .querySelector("[data-slot='chart-particle-line']")
    ?.getAttribute("data-phase");

const particleCanvas = () =>
  document.querySelector("[data-slot='chart-particle-canvas']");

let canvas: Canvas2DMock;

beforeEach(() => {
  canvas = installCanvas2DMock({ height: 300, width: 600 });
  installPathMeasure();
  vi.stubGlobal("Path2D", Path2DStub);
});

afterEach(() => {
  uninstallCanvas2DMock();
  removePathMeasure();
  vi.unstubAllGlobals();
});

describe("ParticleLine reveal", () => {
  it("assembles particles on a canvas, then rests as a plain line", () => {
    const { container } = render(<Subject />);
    expect(phaseOf(container)).toBe("reveal");
    expect(particleCanvas()).toHaveAttribute("aria-hidden", "true");
    const line = container.querySelector("[data-mark='line']");
    expect(line?.getAttribute("d")).toMatch(/^M/);

    runFramesFor(300);
    const ctx = canvas.last();
    expect(ctx?.fillRect).toHaveBeenCalled();
    // The burning front strokes the line while the reveal runs.
    expect(ctx?.stroke).toHaveBeenCalled();

    runFramesFor(3000);
    expect(phaseOf(container)).toBe("rest");
    expect(particleCanvas()).toBeNull();
    const clip = container.querySelector(
      "[data-slot='chart-particle-line'] clipPath rect",
    );
    expect(Number(clip?.getAttribute("width"))).toBeGreaterThan(0);
  });

  it.each(["comet", "stardust"] as const)(
    "runs the %s effect to the end",
    (effect) => {
      const { container } = render(
        <Subject delay={50} duration={400} effect={effect} spread={200} />,
      );
      runFramesFor(250);
      const ctx = canvas.last();
      expect(ctx?.fillRect).toHaveBeenCalled();
      if (effect === "comet") {
        expect(ctx?.createRadialGradient).toHaveBeenCalled();
      } else {
        expect(ctx?.createRadialGradient).not.toHaveBeenCalled();
      }
      runFramesFor(2000);
      expect(phaseOf(container)).toBe("rest");
    },
  );

  it("skips the burning front without Path2D or with no trail", () => {
    vi.stubGlobal("Path2D", undefined);
    const { container } = render(
      <Subject easing={[0.2, 0, 0.2, 1]} trail={0} />,
    );
    runFramesFor(200);
    expect(canvas.last()?.stroke).not.toHaveBeenCalled();
    runFramesFor(3000);
    expect(phaseOf(container)).toBe("rest");
  });

  it("stops at the auto-play limit even with a very long reveal", () => {
    const { container } = render(<Subject duration={60_000} />);
    runFramesFor(4900, { maxFrames: 1000, stepMs: 50 });
    expect(phaseOf(container)).toBe("reveal");
    runFramesFor(300, { stepMs: 50 });
    expect(phaseOf(container)).toBe("rest");
  });

  it("rests at once when paths cannot be measured", () => {
    removePathMeasure();
    const { container } = render(<Subject />);
    expect(phaseOf(container)).toBe("rest");
    expect(particleCanvas()).toBeNull();
  });

  it("rests at once when canvas is not supported", () => {
    uninstallCanvas2DMock();
    canvas = installCanvas2DMock({ supported: false });
    const { container } = render(<Subject />);
    expect(phaseOf(container)).toBe("rest");
  });

  it("is a plain line under reduced motion", () => {
    uninstallCanvas2DMock();
    canvas = installCanvas2DMock({
      matchMedia: (query) => query.includes("prefers-reduced-motion"),
    });
    const { container } = render(<Subject />);
    expect(phaseOf(container)).toBe("rest");
    expect(particleCanvas()).toBeNull();
    expect(canvas.contexts).toHaveLength(0);
  });

  it("does not reveal while the chart is loading", () => {
    const { container } = render(<Subject chart={{ status: "loading" }} />);
    expect(
      container.querySelector("[data-slot='chart-particle-line']"),
    ).toBeNull();
    expect(particleCanvas()).toBeNull();
  });
});

describe("ParticleLine transitions", () => {
  const settle = (ui: React.ReactElement) => {
    const utils = render(ui);
    runFramesFor(3000);
    expect(phaseOf(utils.container)).toBe("rest");
    return utils;
  };

  it.each([
    ["shatter", undefined],
    ["dissolve", "rtl"],
    ["flow", "edges"],
    ["vortex", "random"],
    ["shatter", "ltr"],
  ] as const)(
    "flies %s particles to the new line (order %s)",
    (mode, order) => {
      const { container, rerender } = settle(
        <Subject data={rowsA} transition={{ duration: 800, mode, order }} />,
      );
      rerender(
        <Subject data={rowsB} transition={{ duration: 800, mode, order }} />,
      );
      expect(phaseOf(container)).toBe("morph");
      const group = container.querySelector(
        "[data-slot='chart-particle-line'] > g",
      ) as SVGGElement;
      expect(group.style.opacity).toBe("0");

      runFramesFor(600);
      const ctx = canvas.last();
      expect(ctx?.fillRect).toHaveBeenCalled();

      runFramesFor(5000, { maxFrames: 1000 });
      expect(phaseOf(container)).toBe("rest");
      expect(group.style.opacity).toBe("");
    },
  );

  it("uses a custom flight length and preset overrides", () => {
    const transition = {
      duration: 200,
      heat: 1.5,
      landing: 0.1,
      mode: "dissolve",
      stagger: 0,
    } as const;
    const { container, rerender } = settle(
      <Subject data={rowsA} transition={transition} />,
    );
    rerender(<Subject data={rowsB} transition={transition} />);
    expect(phaseOf(container)).toBe("morph");
    runFramesFor(1500);
    expect(phaseOf(container)).toBe("rest");
  });

  it("morphs like a plain line when transition is false", () => {
    const { container, rerender } = settle(
      <Subject data={rowsA} transition={false} />,
    );
    rerender(<Subject data={rowsB} transition={false} />);
    expect(phaseOf(container)).toBe("rest");
  });

  it("does not start a transition when the same data re-renders", () => {
    const { container, rerender } = settle(<Subject data={rowsA} />);
    rerender(<Subject data={rowsA} strokeWidth={3} />);
    expect(phaseOf(container)).toBe("rest");
  });
});

describe("ParticleLine highlight and paint", () => {
  const focusFirstPoint = () => {
    const plot = screen.getByRole("group", { name: "Revenue" });
    act(() => {
      plot.focus();
    });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
  };

  it("dims the line and draws a masked segment around the active point", () => {
    const { container } = render(
      <Subject highlight={{ dimOpacity: 0.1, span: 1 }} />,
    );
    runFramesFor(3000);
    focusFirstPoint();
    expect(
      container.querySelector("[data-slot='chart-particle-line-highlight']"),
    ).not.toBeNull();
    expect(container.querySelector("[data-mark='line']")).toHaveAttribute(
      "opacity",
      "0.1",
    );
    expect(container.querySelector("mask")).not.toBeNull();
  });

  it("keeps the full line when the highlight is off", () => {
    const { container } = render(<Subject highlight={false} />);
    runFramesFor(3000);
    focusFirstPoint();
    expect(
      container.querySelector("[data-slot='chart-particle-line-highlight']"),
    ).toBeNull();
    expect(container.querySelector("[data-mark='line']")).toHaveAttribute(
      "opacity",
      "1",
    );
  });

  it("spreads several roles across the plot with a gradient", () => {
    const { container } = render(
      <Subject
        className="hero-line"
        colors={["chart-1", "chart-2", "chart-3"]}
      />,
    );
    const root = container.querySelector("[data-slot='chart-particle-line']");
    expect(root).toHaveClass("hero-line");
    const stops = root?.querySelectorAll("stop") ?? [];
    expect(stops).toHaveLength(3);
    expect(
      container.querySelector("[data-mark='line']")?.getAttribute("stroke"),
    ).toMatch(/^url\(#.*-gradient\)$/);
    runFramesFor(3000);
    expect(phaseOf(container)).toBe("rest");
  });

  it("paints a single role straight from the palette", () => {
    const { container } = render(<Subject color="chart-4" />);
    expect(
      container.querySelector("[data-mark='line']")?.getAttribute("stroke"),
    ).toContain("chart-4");
  });

  it("re-reads its palette when the theme changes", async () => {
    render(<Subject />);
    await act(async () => {
      document.documentElement.classList.add("dark");
      await Promise.resolve();
    });
    runFramesFor(3000);
    document.documentElement.classList.remove("dark");
    expect(canvas.contexts.length).toBeGreaterThan(0);
  });
});

describe("ParticleLine exports", () => {
  it("registers as a line series and ships tuned presets", () => {
    expect(ParticleLineDefault).toBe(ParticleLine);
    expect(
      (ParticleLine as unknown as { chartRole: unknown }).chartRole,
    ).toEqual({ series: "line", stackable: false });
    for (const preset of Object.values(PARTICLE_LINE_TRANSITIONS)) {
      expect(preset.durationScale).toBeGreaterThan(0);
      expect(preset.size[0]).toBeLessThan(preset.size[1]);
    }
  });
});
