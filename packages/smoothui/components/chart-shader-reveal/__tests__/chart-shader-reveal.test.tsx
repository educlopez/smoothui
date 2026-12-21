import { act, fireEvent, render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Canvas2DMock,
  installCanvas2DMock,
  runFramesFor as runFrames,
  uninstallCanvas2DMock,
} from "../../../test-utils/canvas-2d";
import { Area, AreaChart } from "../../area-chart";
import ChartShaderRevealDefault, {
  ChartShaderReveal,
  SHADER_REVEAL_DEFAULTS,
  SHADER_REVEAL_MARKS,
  ShaderReveal,
  ShaderStage,
  supportsHtmlInCanvas,
  useShaderStage,
} from "../index";
import { createGlStub, type GlStub } from "./gl-stub";

/* -------------------------------------------------------------------------- */
/* jsdom stand-ins                                                            */
/* -------------------------------------------------------------------------- */

interface Row {
  month: string;
  visitors: number;
}

const rows: Row[] = [
  { month: "Jan", visitors: 120 },
  { month: "Feb", visitors: 180 },
  { month: "Mar", visitors: 150 },
  { month: "Apr", visitors: 240 },
];

const runFramesFor = (
  ms: number,
  options: { maxFrames?: number; stepMs?: number } = {},
) => runFrames(ms, { stepMs: 50, ...options });

let canvas2d: Canvas2DMock;
let gls: GlStub[] = [];
let webgl = true;
let restorers: (() => void)[] = [];

/** Defines `key` on `proto` for the test and restores the previous descriptor afterwards. */
function patch(proto: object, key: string, descriptor: PropertyDescriptor) {
  const previous = Object.getOwnPropertyDescriptor(proto, key);
  Object.defineProperty(proto, key, { configurable: true, ...descriptor });
  restorers.push(() => {
    if (previous) {
      Object.defineProperty(proto, key, previous);
    } else {
      delete (proto as Record<string, unknown>)[key];
    }
  });
}

/** `instanceof SVGRectElement` and friends, keyed on the tag (jsdom has no per-shape SVG classes). */
const shapeClass = (tag: string) => ({
  [Symbol.hasInstance]: (value: unknown) =>
    value instanceof Element && value.localName === tag,
});

const numberAttr = (name: string) => ({
  get(this: Element) {
    return { baseVal: { value: Number(this.getAttribute(name) ?? 0) } };
  },
});

class Path2DStub {
  readonly ops: string[] = [];
  constructor(d?: string) {
    if (d) {
      this.ops.push(`d:${d}`);
    }
  }
  rect() {
    this.ops.push("rect");
  }
  arc() {
    this.ops.push("arc");
  }
  ellipse() {
    this.ops.push("ellipse");
  }
  moveTo() {
    this.ops.push("moveTo");
  }
  lineTo() {
    this.ops.push("lineTo");
  }
  closePath() {
    this.ops.push("closePath");
  }
}

const SVG_CLASSES: Record<string, string> = {
  a: "SVGAElement",
  circle: "SVGCircleElement",
  ellipse: "SVGEllipseElement",
  g: "SVGGElement",
  line: "SVGLineElement",
  path: "SVGPathElement",
  polygon: "SVGPolygonElement",
  polyline: "SVGPolylineElement",
  rect: "SVGRectElement",
};

function installSvgStubs() {
  for (const [tag, name] of Object.entries(SVG_CLASSES)) {
    vi.stubGlobal(name, shapeClass(tag));
  }
  vi.stubGlobal("Path2D", Path2DStub);
  const proto = SVGElement.prototype;
  for (const name of [
    "x",
    "y",
    "width",
    "height",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "x1",
    "y1",
    "x2",
    "y2",
  ]) {
    patch(proto, name, numberAttr(name));
  }
  patch(proto, "getCTM", {
    value(this: Element) {
      return this.hasAttribute("data-no-ctm")
        ? null
        : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    },
  });
  patch(proto, "getBoundingClientRect", {
    value(this: Element) {
      const top = Number(this.getAttribute("data-top") ?? 0);
      return {
        bottom: top + 200,
        height: 200,
        left: 0,
        right: 400,
        top,
        width: 400,
        x: 0,
        y: top,
      };
    },
  });
}

/** Computed style that reads an SVG's presentation attributes. */
function installComputedStyle() {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el) => {
    const style = real(el);
    return {
      color: style.color,
      contain: "",
      fill: el.getAttribute("fill") ?? "",
      filter: "none",
      position: el.getAttribute("data-position") ?? "static",
      stroke: el.getAttribute("stroke") ?? "",
      strokeWidth: el.getAttribute("stroke-width") ?? "",
      transform: "none",
    } as unknown as CSSStyleDeclaration;
  });
}

function installWebgl() {
  const twoD = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function getContext(
    this: HTMLCanvasElement,
    id: string,
    ...rest: unknown[]
  ) {
    if (id === "webgl" || id === "experimental-webgl") {
      if (!webgl) {
        return null;
      }
      const gl = createGlStub();
      gls.push(gl);
      return gl;
    }
    return (twoD as (...args: unknown[]) => unknown).call(this, id, ...rest);
  } as typeof HTMLCanvasElement.prototype.getContext;
}

const drawCount = () =>
  gls.reduce((n, gl) => n + (gl.drawArrays?.mock.calls.length ?? 0), 0);

const engineCanvas = () =>
  document.querySelector<HTMLCanvasElement>(
    "[data-slot='chart-shader-reveal']",
  );

function setup({ reducedMotion = false }: { reducedMotion?: boolean } = {}) {
  canvas2d = installCanvas2DMock({
    height: 300,
    matchMedia: (q) =>
      reducedMotion
        ? q.includes("prefers-reduced-motion")
        : q.includes("hover") || q.includes("pointer: fine"),
    width: 600,
  });
  installWebgl();
  installSvgStubs();
  installComputedStyle();
}

beforeEach(() => {
  gls = [];
  webgl = true;
  restorers = [];
});

afterEach(() => {
  uninstallCanvas2DMock();
  for (const restore of restorers.reverse()) {
    restore();
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function VisitorsChart({
  children,
  fill,
}: {
  children?: ReactNode;
  fill?: string;
}) {
  return (
    <AreaChart aria-label="Visitors" data={rows}>
      <Area dataKey="visitors" fill={fill} />
      {children}
    </AreaChart>
  );
}

/* -------------------------------------------------------------------------- */
/* Pure exports                                                               */
/* -------------------------------------------------------------------------- */

describe("exports", () => {
  it("ships defaults, the default mark selector and the default export", () => {
    expect(ChartShaderRevealDefault).toBe(ChartShaderReveal);
    expect(SHADER_REVEAL_DEFAULTS.effect).toBe("aurora");
    expect(SHADER_REVEAL_MARKS).toContain(
      '[data-mark="notch"][data-lit="true"]',
    );
    expect(SHADER_REVEAL_MARKS).toContain(':not([data-mark*="label"])');
  });

  it("detects HTML-in-Canvas support", () => {
    expect(supportsHtmlInCanvas()).toBe(false);
    vi.stubGlobal("CanvasRenderingContext2D", {
      prototype: { drawElementImage: vi.fn() },
    });
    patch(HTMLCanvasElement.prototype, "requestPaint", { value: () => 0 });
    expect(supportsHtmlInCanvas()).toBe(true);
  });

  it("exposes the enclosing stage", () => {
    expect(renderHook(() => useShaderStage()).result.current).toBeNull();
    const { result } = renderHook(() => useShaderStage(), {
      wrapper: ({ children }) => <ShaderStage disabled>{children}</ShaderStage>,
    });
    expect(result.current).toEqual({ disabled: true });
  });
});

/* -------------------------------------------------------------------------- */
/* Inside a cartesian chart                                                   */
/* -------------------------------------------------------------------------- */

describe("ChartShaderReveal in an area chart", () => {
  it("draws the light over the chart while it reveals, then rests", () => {
    setup();
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal effect="electric" fx={{ bolts: 6 }} />
      </VisitorsChart>,
    );
    const canvas = engineCanvas();
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas).toHaveAttribute("data-effect", "electric");
    expect(canvas).toHaveAttribute("data-mode", "overlay");
    expect(canvas?.style.mixBlendMode).toBe("plus-lighter");
    expect(
      container.querySelector("[data-slot='chart-shader-reveal-anchor']"),
    ).not.toBeNull();

    runFramesFor(600);
    expect(drawCount()).toBeGreaterThan(1);
    // The marks were rasterised into the mask.
    const mask = canvas2d.contexts.find((c) => c.fill.mock.calls.length > 0);
    expect(mask).toBeDefined();

    runFramesFor(8000, { maxFrames: 400 });
    const settled = drawCount();
    runFramesFor(500);
    expect(drawCount()).toBe(settled);
  });

  it("lights only the strokes with fill off and reads the live SVG with shape dom", () => {
    setup();
    render(
      <VisitorsChart fill="none">
        <ChartShaderReveal
          affect={{ background: true, crosshair: true, grid: true }}
          blend="normal"
          palette={["chart-2", "chart-3", "chart-4", "chart-5"]}
          shape="dom"
        />
      </VisitorsChart>,
    );
    expect(engineCanvas()?.style.mixBlendMode).toBe("normal");
    runFramesFor(400);
    expect(drawCount()).toBeGreaterThan(1);
  });

  it("wakes around the pointer and goes out after it leaves", () => {
    setup();
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal palette="series" />
      </VisitorsChart>,
    );
    runFramesFor(8000, { maxFrames: 400 });
    const rested = drawCount();
    const host = container.querySelector("[data-slot='chart']") as HTMLElement;
    fireEvent.pointerMove(host, { clientX: 100, clientY: 50 });
    runFramesFor(300);
    expect(drawCount()).toBeGreaterThan(rested);
    fireEvent.pointerLeave(host);
    runFramesFor(2000);
    const out = drawCount();
    runFramesFor(300);
    expect(drawCount()).toBe(out);
  });

  it("puts the hover light out five seconds after the last move", () => {
    setup();
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal />
      </VisitorsChart>,
    );
    runFramesFor(8000, { maxFrames: 400 });
    const host = container.querySelector("[data-slot='chart']") as HTMLElement;
    fireEvent.pointerMove(host, { clientX: 10, clientY: 10 });
    runFramesFor(7000, { maxFrames: 400 });
    const out = drawCount();
    runFramesFor(300);
    expect(drawCount()).toBe(out);
  });

  it("ignores the pointer with hover off", () => {
    setup();
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal hover={false} />
      </VisitorsChart>,
    );
    runFramesFor(8000, { maxFrames: 400 });
    const rested = drawCount();
    const host = container.querySelector("[data-slot='chart']") as HTMLElement;
    fireEvent.pointerMove(host, { clientX: 10, clientY: 10 });
    runFramesFor(300);
    expect(drawCount()).toBe(rested);
  });

  it("renders nothing without WebGL, leaving the chart as it is", () => {
    setup();
    webgl = false;
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toBeNull();
    expect(container.querySelector("[data-mark]")).not.toBeNull();
  });

  it("renders nothing under reduced motion", () => {
    setup({ reducedMotion: true });
    render(
      <VisitorsChart>
        <ChartShaderReveal />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toBeNull();
  });

  it.each([true, 0.3])(
    "draws one frozen frame for still=%s, even under reduced motion",
    (still) => {
      setup({ reducedMotion: true });
      render(
        <VisitorsChart>
          <ChartShaderReveal halftone={4} still={still} />
        </VisitorsChart>,
      );
      expect(engineCanvas()).not.toBeNull();
      expect(drawCount()).toBeGreaterThan(0);
      // A still frame redraws only when its inputs change: no loop keeps running.
      runFramesFor(500);
      const drawn = drawCount();
      runFramesFor(500);
      expect(drawCount()).toBe(drawn);
    },
  );

  it("re-reads colours and redraws a still frame when the theme changes", async () => {
    setup();
    render(
      <VisitorsChart>
        <ChartShaderReveal still />
      </VisitorsChart>,
    );
    const drawn = drawCount();
    await act(async () => {
      document.documentElement.classList.add("dark");
      await Promise.resolve();
    });
    expect(drawCount()).toBeGreaterThan(drawn);
    document.documentElement.classList.remove("dark");
  });

  it("releases its context when it unmounts", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    setup();
    const { unmount } = render(
      <VisitorsChart>
        <ChartShaderReveal />
      </VisitorsChart>,
    );
    const [gl] = gls;
    unmount();
    expect(gl.deleteProgram).toHaveBeenCalled();
    vi.runAllTimers();
    expect(gl.loseContext).toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/* Capture mode                                                               */
/* -------------------------------------------------------------------------- */

describe("capture mode", () => {
  /** HTML-in-Canvas: `drawElementImage` on 2D contexts and a `requestPaint` that fires `paint`. */
  function installHtmlInCanvas({ fail = false } = {}) {
    vi.stubGlobal("CanvasRenderingContext2D", {
      prototype: { drawElementImage: vi.fn() },
    });
    const drawElementImage = vi.fn(() => {
      if (fail) {
        throw new Error("taint");
      }
    });
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function withDraw(
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) {
      const ctx = (getContext as (...a: unknown[]) => unknown).apply(
        this,
        args,
      ) as Record<string, unknown> | null;
      if (ctx && args[0] === "2d") {
        ctx.drawElementImage = drawElementImage;
      }
      return ctx;
    } as typeof HTMLCanvasElement.prototype.getContext;
    patch(HTMLCanvasElement.prototype, "requestPaint", {
      value(this: HTMLCanvasElement) {
        this.dispatchEvent(new Event("paint"));
      },
    });
    return drawElementImage;
  }

  it("draws a relabelled copy of the chart through the shader", () => {
    setup();
    const drawElementImage = installHtmlInCanvas();
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal mode="capture" />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toHaveAttribute("data-mode", "capture");
    runFramesFor(300);
    expect(drawElementImage).toHaveBeenCalled();
    const source = container.querySelector(
      "[data-slot='chart-shader-capture-source']",
    ) as HTMLCanvasElement;
    expect(source).not.toBeNull();
    expect(source.getAttribute("content")).toBe("drawable");
    const copyIds = [...source.querySelectorAll("[id]")].map((el) => el.id);
    expect(copyIds.length).toBeGreaterThan(0);
    expect(copyIds.every((id) => id.endsWith("-shader-copy"))).toBe(true);
    const refs = [...source.querySelectorAll("[clip-path], [fill]")]
      .map((el) => el.getAttribute("clip-path") ?? el.getAttribute("fill"))
      .filter((v): v is string => !!v?.startsWith("url("));
    expect(refs.every((r) => r.includes("-shader-copy"))).toBe(true);
    // While the copy stands in, the real SVG is hidden but stays in the tree.
    expect(engineCanvas()?.dataset.capture).toBe("drawable");
    const svg = container.querySelector(
      "[data-slot='chart'] svg",
    ) as SVGElement;
    expect(svg.style.opacity).toBe("0");

    // A change inside the chart marks the copy stale.
    act(() => {
      svg.setAttribute("data-touched", "1");
    });
    runFramesFor(8000, { maxFrames: 400 });
    expect(svg.style.opacity).toBe("");
    expect(engineCanvas()?.dataset.capture).toBeUndefined();
  });

  it("falls back to the overlay when painting the copy fails", () => {
    setup();
    installHtmlInCanvas({ fail: true });
    const { container } = render(
      <VisitorsChart>
        <ChartShaderReveal mode="auto" />
      </VisitorsChart>,
    );
    runFramesFor(300);
    expect(
      container.querySelector("[data-slot='chart-shader-capture-source']"),
    ).toBeNull();
    expect(engineCanvas()?.dataset.capture).toBeUndefined();
  });

  it("uses the overlay when asked, on Android in auto, and for still frames", () => {
    setup();
    installHtmlInCanvas();
    const { rerender } = render(
      <VisitorsChart>
        <ChartShaderReveal mode="overlay" />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toHaveAttribute("data-mode", "overlay");
    rerender(
      <VisitorsChart>
        <ChartShaderReveal mode="capture" still={0.5} />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toHaveAttribute("data-mode", "overlay");
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Linux; Android 14)",
    );
    rerender(
      <VisitorsChart>
        <ChartShaderReveal mode="auto" />
      </VisitorsChart>,
    );
    expect(engineCanvas()).toHaveAttribute("data-mode", "overlay");
  });
});

/* -------------------------------------------------------------------------- */
/* Generic ShaderReveal                                                       */
/* -------------------------------------------------------------------------- */

function Marks({ top = 0 }: { top?: number }) {
  return (
    <svg aria-hidden="true" data-top={top} height={200} width={400}>
      <defs>
        <clipPath id="clip">
          <rect data-mark="hidden-clip" height={10} width={10} />
        </clipPath>
      </defs>
      <path d="M0 0L10 10" data-mark="bar" fill="rgb(255, 0, 0)" />
      <rect
        data-mark="bar"
        fill="url(#pattern)"
        height={20}
        stroke="rgb(0, 0, 255)"
        strokeWidth={2}
        width={10}
        x={2}
        y={3}
      />
      <circle cx={5} cy={5} data-mark="dot" fill="oklch(0.6 0.2 20)" r={3} />
      <ellipse cx={5} cy={5} data-mark="dot" rx={3} ry={2} stroke="red" />
      <line
        data-mark="link"
        stroke="rgb(0, 0, 0)"
        strokeWidth={1}
        x1={0}
        x2={10}
        y1={0}
        y2={10}
      />
      <polygon data-mark="slice" fill="rgb(1, 2, 3)" points="0,0 10,0 10,10" />
      <polyline data-mark="trail" points="0 0 5 5 10 0" stroke="rgb(1,1,1)" />
      <g data-mark="group">
        <rect fill="rgb(9, 9, 9)" height={4} width={4} />
      </g>
      <text data-mark="value">12</text>
      <rect data-mark="bar" data-no-ctm fill="rgb(9, 9, 9)" />
      <g data-shader-keep>
        <rect data-mark="bar" fill="rgb(9, 9, 9)" />
      </g>
      <rect data-mark="axis-tick" fill="rgb(9, 9, 9)" />
    </svg>
  );
}

describe("ShaderReveal outside a chart", () => {
  it("finds the marks of a stage, sweeps light across them and rests", () => {
    setup();
    render(
      <ShaderStage className="w-96">
        <Marks />
        <ChartShaderReveal fill={false} shape="dom" />
      </ShaderStage>,
    );
    const canvas = engineCanvas();
    expect(canvas).not.toBeNull();
    expect(canvas?.style.width).toBe(`${400 + 48}px`);
    runFramesFor(400);
    const mask = canvas2d.contexts.find((c) => c.fill.mock.calls.length > 0);
    // path, polygon, group rect and circle filled; keep, hidden and no-ctm skipped.
    expect(mask?.fill.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(mask?.stroke).toHaveBeenCalled();
    runFramesFor(8000, { maxFrames: 400 });
    const rested = drawCount();
    runFramesFor(300);
    expect(drawCount()).toBe(rested);
  });

  it("measures against a positioned ancestor", () => {
    setup();
    render(
      <div data-position="relative">
        <ShaderStage>
          <Marks />
          <ShaderReveal marks="[data-mark='bar']" />
        </ShaderStage>
      </div>,
    );
    expect(engineCanvas()).not.toBeNull();
  });

  it("spans several SVGs from their common ancestor", () => {
    setup();
    render(
      <ShaderStage>
        <div>
          <Marks top={0} />
        </div>
        <div>
          <Marks top={200} />
        </div>
        <ShaderReveal />
      </ShaderStage>,
    );
    const canvas = engineCanvas();
    expect(canvas?.style.height).toBe(`${400 + 48}px`);
    runFramesFor(300);
    expect(drawCount()).toBeGreaterThan(0);
  });

  it("sweeps again when the marks change with trackChanges", async () => {
    setup();
    const { container } = render(
      <ShaderStage>
        <Marks />
        <ShaderReveal trackChanges />
      </ShaderStage>,
    );
    runFramesFor(8000, { maxFrames: 400 });
    const rested = drawCount();
    await act(async () => {
      container.querySelector("path")?.setAttribute("d", "M0 0L20 20");
      await Promise.resolve();
    });
    runFramesFor(300);
    expect(drawCount()).toBeGreaterThan(rested);
  });

  it("draws nothing in a disabled stage or with nothing to light", () => {
    setup();
    const { rerender } = render(
      <ShaderStage disabled>
        <Marks />
        <ShaderReveal />
      </ShaderStage>,
    );
    expect(engineCanvas()).toBeNull();
    rerender(
      <div>
        <ShaderReveal />
      </div>,
    );
    expect(engineCanvas()).toBeNull();
  });
});
