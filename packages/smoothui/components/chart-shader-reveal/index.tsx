"use client";

import {
  type ChartColor,
  useChartMotion,
  useInView,
  useOptionalChart,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  type ChartEffectRgb,
  cssColorToRgb,
  observeThemeChange,
  resolveChartColors,
} from "./chart-effect-colors";
import {
  packEffectParams,
  type ShaderRevealEffect,
  ShaderRevealRenderer,
} from "./chart-shader-gl";

export {
  SHADER_REVEAL_EFFECT_PARAMS,
  SHADER_REVEAL_EFFECTS,
  type ShaderRevealEffect,
  type ShaderRevealParam,
} from "./chart-shader-gl";

/** Colours of the light: the first four palette roles, each mark in its own role, or four roles of your own. */
export type ShaderRevealPalette =
  | "chart"
  | "series"
  | [ChartColor, ChartColor, ChartColor, ChartColor];

/** Props `ChartShaderReveal` and the generic `ShaderReveal` share. */
export interface ShaderRevealSharedProps {
  /** What the light may touch besides the marks. Defaults to the marks only. */
  affect?: { grid?: boolean; background?: boolean; crosshair?: boolean };
  /** Width of the leading wavefront, in pixels. Defaults to 28. */
  band?: number;
  /** Canvas overhang in pixels, room for the glow to spill past the plot. Defaults to 24. */
  bleed?: number;
  /** Compositing. `plus-lighter` adds light (dark surfaces); `normal` suits light ones. Defaults to `plus-lighter`. */
  blend?: "plus-lighter" | "normal" | "screen";
  className?: string;
  /** How far capture mode bends the chart's own pixels where the light passes, 0 to 2. 0 keeps them still. Defaults
   * to 1. */
  distort?: number;
  /** Look of the reveal. Defaults to `aurora`. */
  effect?: ShaderRevealEffect;
  /** Settings of the chosen effect, such as `{ bolts: 6, lead: 160 }` for electric (`SHADER_REVEAL_EFFECT_PARAMS`). */
  fx?: Record<string, number>;
  /** Halftone dot cell in pixels; 0 turns it off. Defaults to 0. */
  halftone?: number;
  /** Wake the effect around the pointer once the chart has settled. Defaults to true. */
  hover?: boolean;
  /** Size of the pointer's pool of light, in pixels. Defaults to 90. */
  hoverRadius?: number;
  /** Overall brightness. Defaults to 1. */
  intensity?: number;
  /** Afterglow fade once the reveal lands, in milliseconds. Defaults to 700. */
  linger?: number;
  /** How the effect reaches the screen. `overlay` draws light over the chart. `capture` draws the chart's own pixels
   * into the shader with HTML-in-Canvas, so the light can bend them; where the browser lacks it, it draws the
   * overlay. `auto` uses capture where supported (not on Android) and the overlay elsewhere. `still` always draws the
   * overlay. Defaults to `auto`. */
  mode?: "auto" | "overlay" | "capture";
  /** Colours of the light. Defaults to `chart` (chart-1 to chart-4). */
  palette?: ShaderRevealPalette;
  /** Draw one frozen, lit frame instead of animating (screenshots, social cards). A number places the front, 0 to 1
   * across the plot; `true` is 0.9. It draws under reduced motion too. */
  still?: boolean | number;
  /** Length of the afterglow behind the front, in pixels. Defaults to 160. */
  trail?: number;
  /** Light washed through filled shapes, 0 to 1. Defaults to 0.5. */
  wash?: number;
  /** How far the front bends with noise, in pixels. Defaults to 36. */
  wobble?: number;
}

/**
 * Opt-in WebGL light that rides a chart's reveal (aurora, strings, electric, glitch, matrix), coloured from chart
 * roles. It renders nothing without WebGL or under reduced motion. For a chart on a landing, demo or launch report
 * where the reveal is a moment; never on a working dashboard.
 */
export interface ChartShaderRevealProps extends ShaderRevealSharedProps {
  /** Light the area fill; set false on line charts so only the strokes are lit. Defaults to true. */
  fill?: boolean;
  /** `series` reads the series shapes once per data change; `dom` reads the live SVG every frame, for styled fills
   * such as a dither pattern. Defaults to `series`. */
  shape?: "series" | "dom";
}

/** Defaults of the props. */
export const SHADER_REVEAL_DEFAULTS = {
  band: 28,
  bleed: 24,
  blend: "plus-lighter",
  distort: 1,
  effect: "aurora",
  halftone: 0,
  hover: true,
  hoverRadius: 90,
  intensity: 1,
  linger: 700,
  mode: "auto",
  palette: "chart",
  trail: 160,
  wash: 0.5,
  wobble: 36,
} as const satisfies Partial<ShaderRevealSharedProps>;

const DEFAULT_PALETTE: [ChartColor, ChartColor, ChartColor, ChartColor] = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
];
const ALL_ROLES: ChartColor[] = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "chart-6",
  "foreground",
  "comparison",
  "positive",
  "negative",
];
const WHITE: ChartEffectRgb = [1, 1, 1];
const GRID_SELECTOR =
  '[data-slot="chart-grid"] line, [data-shader-grid] line, [data-shader-grid] path';
const BACKGROUND_SELECTOR =
  '[data-slot="chart-background"] rect, [data-slot="chart-background"] path';
const CROSSHAIR_SELECTOR =
  '[data-slot="chart-crosshair"], [data-shader-crosshair]';
const KEEP_SELECTOR =
  "[data-shader-keep], [data-slot='chart-tooltip-panel'], [data-slot='chart-date-pill']";
const HOVER_EASE = 0.18;
/** No loop runs longer than this without input (WCAG 2.2.2). */
const AUTO_PLAY_LIMIT_MS = 5000;
const POINTS_SEPARATOR = /[\s,]+/;
/** Shortest sweep of the generic reveal, so a fast chart reveal still reads as light crossing the marks. */
const MIN_SWEEP_MS = 900;
const SHAPE_SELECTOR = "path, rect, circle, ellipse, line, polygon, polyline";
/** Shapes that are never painted where they sit (definitions, clips, masks, pattern tiles). */
const HIDDEN_SELECTOR = "defs, clipPath, mask, pattern, marker, symbol";

type ShaderLookProps = Omit<
  ShaderRevealSharedProps,
  "affect" | "still" | "mode" | "distort"
>;

/** A timed sweep of the front across the frame, for charts without a cartesian reveal. */
interface SweepWindow {
  duration: number;
  start: number;
}

interface EngineProps extends ShaderLookProps {
  /** Draw the chart's own pixels through the shader (resolved capture mode). */
  capture: boolean;
  distort: number;
  /** Reveal front in SVG pixels while the reveal runs; null once it has landed; undefined for no front. */
  frontRef: RefObject<number | null | undefined>;
  height: number;
  /** Element whose pointer wakes the hover and whose CSS variables give the colours. */
  host: HTMLElement;
  /** Read the marks again every frame (marks that grow, styled fills). */
  liveMask: boolean;
  /** Offset of the SVG inside the canvas's containing block, in CSS pixels. */
  offset: { left: number; top: number };
  onUnavailable: () => void;
  plotLeft: number;
  plotWidth: number;
  /** CSS selector of the marks. */
  selector: string;
  /** Fallback role of a mark whose paint cannot be read (gradient or pattern fills). */
  seriesColorFor: (element: Element) => ChartColor;
  /** Every SVG to read marks from, with its offset in the frame, when the chart draws more than one (a gantt draws
   * one per row). Unset reads `svg` alone. */
  sources?: () => MarkSource[];
  /** Draw one frozen frame with the front at this share of the plot. */
  still?: number;
  svg: SVGSVGElement;
  /** Timed sweep of the front (generic `ShaderReveal`); null for none. */
  sweepRef: RefObject<SweepWindow | null>;
  /** Where the canvas mounts (positioned ancestor of the SVG). */
  target: HTMLElement;
  /** Bumped to wake the loop (reveal progress, data change). */
  wake: number;
  width: number;
}

/** The outline of one SVG mark as a Path2D in its own user space, or null for elements it cannot read. */
function markPath(element: Element): Path2D | null {
  if (element instanceof SVGPathElement) {
    return new Path2D(element.getAttribute("d") ?? "");
  }
  const path = new Path2D();
  if (element instanceof SVGRectElement) {
    path.rect(
      element.x.baseVal.value,
      element.y.baseVal.value,
      element.width.baseVal.value,
      element.height.baseVal.value,
    );
    return path;
  }
  if (element instanceof SVGCircleElement) {
    path.arc(
      element.cx.baseVal.value,
      element.cy.baseVal.value,
      element.r.baseVal.value,
      0,
      Math.PI * 2,
    );
    return path;
  }
  if (element instanceof SVGEllipseElement) {
    path.ellipse(
      element.cx.baseVal.value,
      element.cy.baseVal.value,
      element.rx.baseVal.value,
      element.ry.baseVal.value,
      0,
      0,
      Math.PI * 2,
    );
    return path;
  }
  if (element instanceof SVGLineElement) {
    path.moveTo(element.x1.baseVal.value, element.y1.baseVal.value);
    path.lineTo(element.x2.baseVal.value, element.y2.baseVal.value);
    return path;
  }
  if (
    element instanceof SVGPolygonElement ||
    element instanceof SVGPolylineElement
  ) {
    const pts =
      element
        .getAttribute("points")
        ?.trim()
        .split(POINTS_SEPARATOR)
        .map(Number) ?? [];
    for (let i = 0; i + 1 < pts.length; i += 2) {
      if (i === 0) {
        path.moveTo(pts[i], pts[i + 1]);
      } else {
        path.lineTo(pts[i], pts[i + 1]);
      }
    }
    if (element instanceof SVGPolygonElement) {
      path.closePath();
    }
    return path;
  }
  return null;
}

/** The drawable shapes a selector matches: a matched group (`<g data-mark>`) stands for the shapes inside it. */
function markShapes(svg: SVGSVGElement, selector: string): Element[] {
  const out = new Set<Element>();
  for (const element of svg.querySelectorAll(selector)) {
    if (element instanceof SVGGElement || element instanceof SVGAElement) {
      for (const child of element.querySelectorAll(SHAPE_SELECTOR)) {
        out.add(child);
      }
    } else {
      out.add(element);
    }
  }
  return [...out];
}

/** An SVG whose marks are drawn into the mask, and its offset from the frame's top-left corner in CSS pixels. */
interface MarkSource {
  dx: number;
  dy: number;
  svg: SVGSVGElement;
}

/** Draws the marks of every source into a 2D canvas: alpha is coverage, colour is the mark's own colour. */
function rasterizeMarks(
  canvas: HTMLCanvasElement,
  sources: MarkSource[],
  selector: string,
  bleed: number,
  dpr: number,
  colorFor: (element: Element) => string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const source of sources) {
    drawSourceMarks(ctx, source, selector, bleed, dpr, colorFor);
  }
}

function drawSourceMarks(
  ctx: CanvasRenderingContext2D,
  { svg, dx, dy }: MarkSource,
  selector: string,
  bleed: number,
  dpr: number,
  colorFor: (element: Element) => string,
) {
  for (const element of markShapes(svg, selector)) {
    if (element.closest(KEEP_SELECTOR) || element.closest(HIDDEN_SELECTOR)) {
      continue;
    }
    const graphic = element as SVGGraphicsElement;
    const m = typeof graphic.getCTM === "function" ? graphic.getCTM() : null;
    const path = m ? markPath(element) : null;
    if (!(m && path)) {
      continue;
    }
    ctx.setTransform(
      dpr * m.a,
      dpr * m.b,
      dpr * m.c,
      dpr * m.d,
      dpr * (m.e + bleed + dx),
      dpr * (m.f + bleed + dy),
    );
    const style = getComputedStyle(element);
    const paint = colorFor(element);
    if (
      style.fill &&
      style.fill !== "none" &&
      !(element instanceof SVGLineElement)
    ) {
      ctx.fillStyle = cssColorToRgb(style.fill) ? style.fill : paint;
      ctx.fill(path);
    }
    const width = Number.parseFloat(style.strokeWidth || "0");
    if (style.stroke && style.stroke !== "none" && width > 0) {
      ctx.strokeStyle = cssColorToRgb(style.stroke) ? style.stroke : paint;
      ctx.lineWidth = Math.max(2, width);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(path);
    }
  }
}

type DrawableContext = CanvasRenderingContext2D & {
  drawElementImage?: (
    element: Element,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => void;
};
type DrawableCanvas = HTMLCanvasElement & { requestPaint?: () => void };

/** Where the captured copy sits: the engine canvas's box in its containing block, in CSS pixels. */
interface CaptureBox {
  bleed: number;
  dpr: number;
  height: number;
  left: number;
  top: number;
  width: number;
}

interface CaptureSource {
  /** Paints a fresh copy of the sources; `onPaint` gets the canvas once the browser has drawn it. */
  capture: (sources: MarkSource[], box: CaptureBox) => void;
  dispose: () => void;
}

const URL_REF = /url\(\s*["']?#([^"')\s]+)["']?\s*\)/g;
const COPY_SUFFIX = "-shader-copy";

/**
 * Gives every id in the copy a unique suffix and points its references (`url(#…)`, `href="#…"`) at the renamed ids.
 * A drawable subtree is painted on its own, so references must resolve inside the copy, and the page keeps unique ids.
 */
function relabelCopyIds(copy: SVGSVGElement) {
  const ids = new Set<string>();
  copy.removeAttribute("id");
  for (const el of copy.querySelectorAll("[id]")) {
    ids.add(el.id);
    el.id = `${el.id}${COPY_SUFFIX}`;
  }
  if (ids.size === 0) {
    return;
  }
  for (const el of [copy, ...copy.querySelectorAll("*")]) {
    for (const attr of el.attributes) {
      const { localName, value } = attr;
      if (value.includes("url(")) {
        attr.value = value.replace(URL_REF, (whole, id: string) =>
          ids.has(id) ? `url(#${id}${COPY_SUFFIX})` : whole,
        );
      } else if (
        localName === "href" &&
        value.startsWith("#") &&
        ids.has(value.slice(1))
      ) {
        attr.value = `${value}${COPY_SUFFIX}`;
      }
    }
  }
}

/**
 * HTML-in-Canvas adapter for capture mode. A hidden `content="drawable"` canvas holds an inert copy of the chart's
 * SVGs; on each `paint` event the copy is drawn with `drawElementImage` and handed to `onPaint` for upload. The real
 * chart is never moved: it stays the one interactive, accessible tree. Returns null where the API is missing.
 */
function createCaptureSource(
  parent: HTMLElement,
  onPaint: (canvas: HTMLCanvasElement) => void,
  onFail: () => void,
): CaptureSource | null {
  const input: DrawableCanvas = document.createElement("canvas");
  const ctx: DrawableContext | null = input.getContext("2d");
  if (
    !(
      ctx &&
      typeof ctx.drawElementImage === "function" &&
      typeof input.requestPaint === "function"
    )
  ) {
    return null;
  }
  input.setAttribute("content", "drawable");
  input.setAttribute("aria-hidden", "true");
  input.dataset.slot = "chart-shader-capture-source";
  input.inert = true;
  input.style.cssText =
    "position:absolute;pointer-events:none;opacity:0;contain:strict;";
  parent.append(input);
  let stopped = false;
  const paint = () => {
    const copy = input.firstElementChild;
    if (stopped || !copy || !ctx.drawElementImage) {
      return;
    }
    try {
      ctx.clearRect(0, 0, input.width, input.height);
      ctx.drawElementImage(copy, 0, 0, input.width, input.height);
      onPaint(input);
    } catch {
      onFail();
    }
  };
  input.addEventListener("paint", paint);
  return {
    capture(sources, box) {
      if (stopped) {
        return;
      }
      const w = Math.max(1, Math.round(box.width * box.dpr));
      const h = Math.max(1, Math.round(box.height * box.dpr));
      if (input.width !== w || input.height !== h) {
        input.width = w;
        input.height = h;
      }
      Object.assign(input.style, {
        height: `${box.height}px`,
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
      });
      const frame = document.createElement("div");
      frame.setAttribute("drawable", "");
      frame.style.cssText = `position:relative;width:${box.width}px;height:${box.height}px;`;
      for (const { svg, dx, dy } of sources) {
        const rect = svg.getBoundingClientRect();
        const copy = svg.cloneNode(true) as SVGSVGElement;
        relabelCopyIds(copy);
        Object.assign(copy.style, {
          height: `${rect.height}px`,
          left: `${box.bleed + dx}px`,
          margin: "0",
          opacity: "1",
          position: "absolute",
          top: `${box.bleed + dy}px`,
          width: `${rect.width}px`,
        });
        frame.append(copy);
      }
      input.replaceChildren(frame);
      input.requestPaint?.();
    },
    dispose() {
      stopped = true;
      input.removeEventListener("paint", paint);
      input.remove();
    },
  };
}

/** Hides the real SVGs while the captured copy stands in for them; opacity keeps them focusable, hoverable and in the
 * accessibility tree. Returns the restore function. */
function hideSources(svgs: SVGSVGElement[]): () => void {
  const previous = svgs.map((svg) => svg.style.getPropertyValue("opacity"));
  for (const svg of svgs) {
    svg.style.setProperty("opacity", "0");
  }
  return () => {
    svgs.forEach((svg, i) => {
      if (previous[i]) {
        svg.style.setProperty("opacity", previous[i]);
      } else {
        svg.style.removeProperty("opacity");
      }
    });
  };
}

interface LoopState {
  hover: number;
  hoverTarget: number;
  landedAt: number;
  /** Last pointer move, for the five-second limit on hover light. */
  lastInput: number;
  pointer: [number, number];
  sawFront: boolean;
  started: number;
}

/** Front position and afterglow for one frame of the auto reveal; mutates the loop state. */
function revealFrame(
  state: LoopState,
  now: number,
  front: number | null | undefined,
  bleed: number,
  linger: number,
): { frontPx: number; lit: number; auto: boolean } {
  let frontPx = -1;
  let lit = 0;
  let auto = false;
  if (typeof front === "number") {
    if (state.landedAt) {
      state.started = now;
    }
    frontPx = bleed + front;
    state.landedAt = 0;
    state.sawFront = true;
    auto = true;
  } else if (front === null && !state.landedAt) {
    // A chart that was already at rest when the effect mounted gets no afterglow.
    state.landedAt = state.sawFront ? now : Number.NEGATIVE_INFINITY;
  }
  if (state.landedAt && linger > 0) {
    const fade = 1 - (now - state.landedAt) / linger;
    if (fade > 0) {
      lit = Math.max(lit, fade * 0.6);
      auto = true;
    }
  }
  if (!state.started) {
    state.started = now;
  }
  if (auto && now - state.started >= AUTO_PLAY_LIMIT_MS) {
    return { auto: false, frontPx: -1, lit: 0 };
  }
  return { auto, frontPx, lit };
}

/** Front of a timed sweep in SVG pixels: a number while it crosses the frame, null once it has landed. */
function sweepFront(
  sweep: SweepWindow | null,
  now: number,
  left: number,
  width: number,
  band: number,
): number | null | undefined {
  if (!sweep) {
    return;
  }
  const t = (now - sweep.start) / Math.max(1, sweep.duration);
  if (t >= 1) {
    return null;
  }
  const eased = 1 - (1 - Math.max(0, t)) ** 3;
  return left - band + (width + band * 2) * eased;
}

function ShaderRevealEngine(props: EngineProps) {
  const {
    target,
    svg,
    host,
    width,
    height,
    selector,
    liveMask,
    seriesColorFor,
    frontRef,
    sweepRef,
    offset,
    sources,
    wake,
    still,
    plotLeft,
    plotWidth,
    onUnavailable,
    effect = SHADER_REVEAL_DEFAULTS.effect,
    fx,
    palette = SHADER_REVEAL_DEFAULTS.palette,
    intensity = SHADER_REVEAL_DEFAULTS.intensity,
    band = SHADER_REVEAL_DEFAULTS.band,
    trail = SHADER_REVEAL_DEFAULTS.trail,
    wobble = SHADER_REVEAL_DEFAULTS.wobble,
    wash = SHADER_REVEAL_DEFAULTS.wash,
    linger = SHADER_REVEAL_DEFAULTS.linger,
    blend = SHADER_REVEAL_DEFAULTS.blend,
    bleed = SHADER_REVEAL_DEFAULTS.bleed,
    halftone = SHADER_REVEAL_DEFAULTS.halftone,
    hover = SHADER_REVEAL_DEFAULTS.hover,
    hoverRadius = SHADER_REVEAL_DEFAULTS.hoverRadius,
    capture,
    distort,
    className,
  } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Capture mode: the drawable copy, whether its texture is current, whether it needs repainting, and the restore
   * of the real SVGs while the copy stands in for them. */
  const captureRef = useRef<CaptureSource | null>(null);
  const readyRef = useRef(false);
  const dirtyRef = useRef(true);
  const restoreRef = useRef<(() => void) | null>(null);
  const rendererRef = useRef<ShaderRevealRenderer | null>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const colorsRef = useRef<{
    palette: ChartEffectRgb[];
    roles: Map<ChartColor, string>;
  }>({ palette: [], roles: new Map() });
  const frameRef = useRef(0);
  const stateRef = useRef<LoopState>({
    hover: 0,
    hoverTarget: 0,
    landedAt: 0,
    lastInput: 0,
    pointer: [0, 0],
    sawFront: false,
    started: 0,
  });
  const inView = useInView(canvasRef);
  const inViewRef = useRef(inView);
  useLayoutEffect(() => {
    inViewRef.current = inView;
  }, [inView]);
  const cssWidth = width + bleed * 2;
  const cssHeight = height + bleed * 2;
  const dpr =
    typeof window === "undefined"
      ? 1
      : Math.min(2, window.devicePixelRatio || 1);
  const fxValues = packEffectParams(effect, fx);
  const fxKey = fxValues.join(",");
  const series = palette === "series";
  const roles: ChartColor[] = Array.isArray(palette)
    ? palette
    : DEFAULT_PALETTE;
  const rolesKey = roles.join(",");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `rolesKey` stands for `roles`.
  const readColors = useCallback(() => {
    const unique = Array.from(new Set<ChartColor>([...roles, ...ALL_ROLES]));
    const rgb = resolveChartColors(host, unique);
    const map = new Map<ChartColor, string>();
    unique.forEach((role, i) => {
      const [r, g, b] = rgb[i];
      map.set(
        role,
        `color(srgb ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)})`,
      );
    });
    colorsRef.current = {
      palette: roles.map((role) => rgb[unique.indexOf(role)]),
      roles: map,
    };
  }, [host, rolesKey]);

  const readSources = useCallback(
    (): MarkSource[] => (sources ? sources() : [{ dx: 0, dy: 0, svg }]),
    [sources, svg],
  );

  /** Shows the captured chart in place of the real SVGs, or hands the screen back to them. */
  const showCaptured = useCallback(
    (show: boolean) => {
      const canvas = canvasRef.current;
      if (show && !restoreRef.current) {
        restoreRef.current = hideSources(readSources().map((s) => s.svg));
      } else if (!show && restoreRef.current) {
        restoreRef.current();
        restoreRef.current = null;
      }
      if (canvas) {
        canvas.style.mixBlendMode = show ? "normal" : blend;
        if (show) {
          canvas.dataset.capture = "drawable";
        } else {
          delete canvas.dataset.capture;
        }
      }
    },
    [readSources, blend],
  );

  const rebuildMask = useCallback(() => {
    const renderer = rendererRef.current;
    if (!renderer) {
      return;
    }
    if (!maskRef.current) {
      maskRef.current = document.createElement("canvas");
    }
    const mask = maskRef.current;
    mask.width = Math.max(1, Math.round(cssWidth * dpr));
    mask.height = Math.max(1, Math.round(cssHeight * dpr));
    const roleMap = colorsRef.current.roles;
    rasterizeMarks(
      mask,
      readSources(),
      selector,
      bleed,
      dpr,
      (el) => roleMap.get(seriesColorFor(el)) ?? "transparent",
    );
    renderer.setMask(mask);
  }, [readSources, selector, bleed, dpr, cssWidth, cssHeight, seriesColorFor]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `fxKey` stands for `fxValues`.
  const draw = useCallback(
    (now: number) => {
      const renderer = rendererRef.current;
      if (!renderer) {
        return false;
      }
      const state = stateRef.current;
      let frame = { auto: false, frontPx: -1, lit: 0 };
      if (still === undefined) {
        const front =
          frontRef.current === undefined
            ? sweepFront(sweepRef.current, now, plotLeft, plotWidth, band)
            : frontRef.current;
        frame = revealFrame(state, now, front, bleed, linger);
        // Hover light goes out five seconds after the pointer last moved.
        if (
          state.hoverTarget > 0 &&
          now - state.lastInput >= AUTO_PLAY_LIMIT_MS
        ) {
          state.hoverTarget = 0;
        }
        state.hover += (state.hoverTarget - state.hover) * HOVER_EASE;
        if (state.hover < 0.005) {
          state.hover = 0;
        }
      } else {
        frame.frontPx =
          bleed + plotLeft + Math.min(1, Math.max(0, still)) * plotWidth;
      }
      if (liveMask && (frame.auto || state.hover > 0)) {
        rebuildMask();
      }
      // Capture: repaint the copy when the chart changed, and stand it in for the chart only while the light is on.
      const active = still === undefined && (frame.auto || state.hover > 0);
      const source = captureRef.current;
      if (source && active && dirtyRef.current) {
        dirtyRef.current = false;
        source.capture(readSources(), {
          bleed,
          dpr,
          height: cssHeight,
          left: offset.left - bleed,
          top: offset.top - bleed,
          width: cssWidth,
        });
      }
      if (!active) {
        // At rest the real chart is back; the next wake waits for a fresh copy.
        readyRef.current = false;
        dirtyRef.current = true;
      }
      const showCapture = !!source && active && readyRef.current;
      showCaptured(showCapture);
      const pal = colorsRef.current.palette;
      renderer.render(cssWidth, cssHeight, {
        band,
        blend,
        capture: showCapture,
        distort,
        effect,
        front: frame.frontPx,
        fx: fxValues,
        halftone,
        hover: state.hover,
        hoverRadius,
        intensity,
        lit: frame.lit,
        palette:
          pal.length === 4
            ? (pal as [
                ChartEffectRgb,
                ChartEffectRgb,
                ChartEffectRgb,
                ChartEffectRgb,
              ])
            : [WHITE, WHITE, WHITE, WHITE],
        pointer: state.pointer,
        series,
        time: now / 1000,
        trail,
        wash,
        wobble,
      });
      return (
        still === undefined &&
        (frame.auto || state.hover > 0 || state.hoverTarget > 0)
      );
    },
    [
      frontRef,
      sweepRef,
      still,
      bleed,
      plotLeft,
      plotWidth,
      linger,
      liveMask,
      rebuildMask,
      readSources,
      showCaptured,
      offset.left,
      offset.top,
      dpr,
      blend,
      distort,
      cssWidth,
      cssHeight,
      band,
      trail,
      wobble,
      wash,
      intensity,
      hoverRadius,
      halftone,
      effect,
      series,
      fxKey,
    ],
  );

  const kick = useCallback(() => {
    if (frameRef.current || !rendererRef.current || !inViewRef.current) {
      return;
    }
    const tick = (now: number) => {
      frameRef.current = 0;
      if (!inViewRef.current) {
        // Off screen the loop stops; the real chart takes over.
        readyRef.current = false;
        dirtyRef.current = true;
        showCaptured(false);
        return;
      }
      if (draw(now)) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };
    frameRef.current = requestAnimationFrame(tick);
  }, [draw, showCaptured]);
  const kickRef = useRef(kick);
  useLayoutEffect(() => {
    kickRef.current = kick;
  }, [kick]);

  // Context: created once per canvas, released once the canvas leaves the page so a page with many charts never runs
  // out of contexts (a StrictMode remount keeps the canvas, and with it a context that can still compile).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `onUnavailable` is stable for the life of the effect.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const renderer = ShaderRevealRenderer.create(canvas);
    if (!renderer) {
      onUnavailable();
      return;
    }
    rendererRef.current = renderer;
    return () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      renderer.dispose(false);
      renderer.releaseWhenDetached(canvas);
      rendererRef.current = null;
    };
  }, []);

  // Capture mode: a drawable copy of the chart, painted by the browser and uploaded as the chart texture. Any failure
  // drops back to the overlay with the real chart shown.
  useEffect(() => {
    if (!(capture && rendererRef.current)) {
      return;
    }
    let source: CaptureSource | null = null;
    const release = () => {
      source?.dispose();
      source = null;
      captureRef.current = null;
      readyRef.current = false;
      restoreRef.current?.();
      restoreRef.current = null;
    };
    source = createCaptureSource(
      target,
      (canvas) => {
        rendererRef.current?.setChart(canvas);
        readyRef.current = true;
        kickRef.current();
      },
      release,
    );
    captureRef.current = source;
    dirtyRef.current = true;
    return release;
  }, [capture, target]);

  // Any change inside the chart (reveal progress, crosshair, new data) repaints the copy on the next lit frame. The
  // engine's own opacity switch on the SVG roots is ignored.
  useEffect(() => {
    if (!capture || typeof MutationObserver === "undefined") {
      return;
    }
    const svgs = readSources().map((s) => s.svg);
    const observer = new MutationObserver((records) => {
      const changed = records.some(
        (r) =>
          !(
            r.type === "attributes" &&
            r.attributeName === "style" &&
            svgs.includes(r.target as SVGSVGElement)
          ),
      );
      if (changed) {
        dirtyRef.current = true;
      }
    });
    for (const root of svgs) {
      observer.observe(root, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
    }
    return () => observer.disconnect();
  }, [capture, readSources]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && !restoreRef.current) {
      canvas.style.mixBlendMode = blend;
    }
  }, [blend]);

  // Size, colours and marks.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `wake` re-runs the effect on reveal progress and data changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!(canvas && rendererRef.current)) {
      return;
    }
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    readColors();
    rebuildMask();
    if (still === undefined) {
      kick();
    } else {
      draw(performance.now());
    }
  }, [
    cssWidth,
    cssHeight,
    dpr,
    readColors,
    rebuildMask,
    draw,
    kick,
    still,
    wake,
  ]);

  // Theme switches re-read the roles.
  useEffect(
    () =>
      observeThemeChange(() => {
        dirtyRef.current = true;
        readColors();
        rebuildMask();
        if (still !== undefined) {
          draw(performance.now());
        }
      }),
    [readColors, rebuildMask, draw, still],
  );

  useEffect(() => {
    if (inView) {
      kick();
    }
  }, [inView, kick]);

  // Hover: a pool of light that follows the pointer, eased in and out by the loop.
  useEffect(() => {
    if (!hover || still !== undefined) {
      return;
    }
    const onMove = (event: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      const state = stateRef.current;
      state.pointer = [event.clientX - rect.left, event.clientY - rect.top];
      state.lastInput = performance.now();
      if (state.hoverTarget === 0) {
        rebuildMask();
      }
      state.hoverTarget = 1;
      kick();
    };
    const onLeave = () => {
      stateRef.current.hoverTarget = 0;
      kick();
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [host, hover, still, kick, rebuildMask]);

  return createPortal(
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable; this one is decorative.
    <canvas
      aria-hidden="true"
      className={cn("pointer-events-none absolute", className)}
      data-effect={effect}
      data-mode={capture ? "capture" : "overlay"}
      data-slot="chart-shader-reveal"
      ref={canvasRef}
      style={{
        height: cssHeight,
        left: offset.left - bleed,
        top: offset.top - bleed,
        width: cssWidth,
      }}
    />,
    target,
  );
}

function selectorFor(base: string, affect: ShaderRevealSharedProps["affect"]) {
  const parts = [base];
  if (affect?.grid) {
    parts.push(GRID_SELECTOR);
  }
  if (affect?.background) {
    parts.push(BACKGROUND_SELECTOR);
  }
  if (affect?.crosshair) {
    parts.push(CROSSHAIR_SELECTOR);
  }
  return parts.join(", ");
}

function frontOf(
  chart: NonNullable<ReturnType<typeof useOptionalChart>> | null,
): number | null | undefined {
  if (!chart) {
    return;
  }
  if (chart.revealProgress < 1) {
    return (
      chart.margin.left - 2 + (chart.innerWidth + 4) * chart.revealProgress
    );
  }
  return null;
}

function wakeOf(progress: number) {
  if (Math.round(progress * 100) === 0) {
    return 0;
  }
  return progress < 1 ? 1 : 2;
}

function stillShareOf(still: boolean | number | undefined): number | undefined {
  if (still === true) {
    return 0.9;
  }
  return typeof still === "number" ? still : undefined;
}

const ANDROID = /Android/i;

/** Whether this reveal draws through capture: requested or automatic, supported, and not a frozen `still` frame. */
function resolveCapture(
  mode: ShaderRevealSharedProps["mode"],
  still: number | undefined,
): boolean {
  if (mode === "overlay" || still !== undefined || !supportsHtmlInCanvas()) {
    return false;
  }
  return mode === "capture" || !ANDROID.test(navigator.userAgent);
}

const NO_OFFSET = { left: 0, top: 0 };
const NO_SWEEP: RefObject<SweepWindow | null> = { current: null };

function CartesianShaderReveal({
  fill = true,
  shape = "series",
  still,
  affect,
  mode,
  distort = SHADER_REVEAL_DEFAULTS.distort,
  ...props
}: ChartShaderRevealProps) {
  const chart = useOptionalChart();
  const shouldReduceMotion = useReducedMotion() === true;
  const [unavailable, setUnavailable] = useState(false);
  const frontRef = useRef<number | null | undefined>(undefined);
  const anchorRef = useRef<SVGGElement>(null);
  const [nodes, setNodes] = useState<{
    svg: SVGSVGElement;
    host: HTMLElement;
  } | null>(null);
  const stillShare = stillShareOf(still);
  const reduced = shouldReduceMotion || chart?.motion.reduced === true;
  const enabled =
    !!chart && !unavailable && (stillShare !== undefined || !reduced);

  useLayoutEffect(() => {
    const svg = anchorRef.current?.ownerSVGElement ?? null;
    const host =
      (anchorRef.current?.closest(
        '[data-slot="chart"]',
      ) as HTMLElement | null) ?? null;
    setNodes((prev) =>
      svg && host && (prev?.svg !== svg || prev?.host !== host)
        ? { host, svg }
        : prev,
    );
  }, []);

  const front = frontOf(chart);
  // The engine reads the front from its animation frame, after this commit.
  useLayoutEffect(() => {
    frontRef.current = front;
  }, [front]);

  const seriesRoles = useMemo(
    () => new Map(chart?.series.map((s) => [s.key, s.color] as const) ?? []),
    [chart?.series],
  );
  const seriesColorFor = useCallback(
    (element: Element): ChartColor => {
      const key = element.closest("[data-series]")?.getAttribute("data-series");
      return (key && seriesRoles.get(key)) || "chart-1";
    },
    [seriesRoles],
  );
  const onUnavailable = useCallback(() => setUnavailable(true), []);

  if (!chart) {
    return null;
  }
  const marks = fill
    ? "[data-series] [data-mark]"
    : '[data-series] [data-mark="line"], [data-series] [data-mark="line-tail"]';

  return (
    <g data-slot="chart-shader-reveal-anchor" ref={anchorRef}>
      {enabled && nodes && chart.overlay ? (
        <ShaderRevealEngine
          {...props}
          capture={resolveCapture(mode, stillShare)}
          distort={distort}
          frontRef={frontRef}
          height={chart.height}
          host={nodes.host}
          liveMask={shape === "dom"}
          offset={NO_OFFSET}
          onUnavailable={onUnavailable}
          plotLeft={chart.margin.left}
          plotWidth={chart.innerWidth}
          selector={selectorFor(marks, affect)}
          seriesColorFor={seriesColorFor}
          still={stillShare}
          svg={nodes.svg}
          sweepRef={NO_SWEEP}
          target={chart.overlay}
          wake={wakeOf(chart.revealProgress)}
          width={chart.width}
        />
      ) : null}
    </g>
  );
}

/**
 * A GPU light that rides the reveal of an AreaChart or LineChart, then wakes around the pointer. Opt-in: add it as a
 * child, remove it to turn the effect off. Under reduced motion it draws nothing (unless `still`), off screen it
 * stops, after five seconds without input it rests, and where WebGL is missing it renders nothing so the chart stays
 * as it is. Outside a cartesian chart it hands over to `ShaderReveal`, so it works as a child of any chart.
 */
export function ChartShaderReveal(props: ChartShaderRevealProps) {
  const chart = useOptionalChart();
  if (!chart) {
    const { fill: _fill, shape: _shape, ...shared } = props;
    return <ShaderReveal {...shared} />;
  }
  return <CartesianShaderReveal {...props} />;
}

/** Default marks of `ShaderReveal`: every element a chart marks with `data-mark` or `data-chart-mark`, minus chrome
 * (labels, ticks, axes, grids, tracks, ghosts, legends, unlit gauge notches). */
export const SHADER_REVEAL_MARKS = ["[data-mark]", "[data-chart-mark]"]
  .map(
    (base) =>
      `${base}:not([data-mark*="label"]):not([data-mark*="tick"]):not([data-mark*="axis"]):not([data-mark*="grid"]):not([data-mark*="level"]):not([data-mark*="track"]):not([data-mark^="ghost"]):not([data-mark*="legend"]):not([data-mark*="separator"]):not([data-mark*="weekend"]):not([data-mark*="deadline"]):not([data-mark*="scrubber"]):not([data-mark^="ocean"]):not([data-mark="notch"]):not([data-mark="center-disc"])`,
  )
  .concat('[data-mark="notch"][data-lit="true"]')
  .join(", ");

export interface ShaderRevealProps extends ShaderRevealSharedProps {
  /** CSS selector of the marks to light. Defaults to `SHADER_REVEAL_MARKS`: every data mark of the chart, not its
   * chrome. */
  marks?: string;
  /** Fallback role for `palette="series"` where a mark's paint cannot be read (pattern or gradient fills). Defaults
   * to `chart-1`. */
  seriesColor?: ChartColor;
  /** Sweep the light again when the marks change (new data). Defaults to false. */
  trackChanges?: boolean;
}

interface ShaderRevealNodes {
  height: number;
  host: HTMLElement;
  offset: { left: number; top: number };
  /** The SVG the frame is measured from (the only one, or the first of several). */
  svg: SVGSVGElement;
  /** Every SVG with marks; more than one when the chart draws one per row (gantt). */
  svgs: SVGSVGElement[];
  target: HTMLElement;
  width: number;
}

/** The smallest element that contains every node. */
function commonAncestor(nodes: Element[]): HTMLElement | null {
  let node: HTMLElement | null = nodes[0]?.parentElement ?? null;
  while (node && !nodes.every((n) => node?.contains(n))) {
    node = node.parentElement;
  }
  return node;
}

/** Union of the boxes of `elements`, in viewport pixels. */
function unionRect(elements: Element[]) {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  const rects = elements.map((el) => el.getBoundingClientRect());
  for (const r of rects) {
    left = Math.min(left, r.left);
    top = Math.min(top, r.top);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  return { bottom, left, rects, right, top };
}

/** The element an absolutely positioned child of `from` is placed against, or null for the page. */
function containingBlock(from: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = from;
  while (node && node !== document.body) {
    const style = getComputedStyle(node);
    if (
      style.position !== "static" ||
      style.transform !== "none" ||
      style.filter !== "none" ||
      style.contain.includes("paint")
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/** Where the generic reveal draws: the chart's SVG with the most marks, its parent and the offset between them. */
function locateNodes(
  anchor: Element,
  selector: string,
): ShaderRevealNodes | null {
  const host =
    (anchor.closest('[data-slot="chart"]') as HTMLElement | null) ??
    (anchor.closest('[data-slot="shader-stage"]') as HTMLElement | null);
  const own = anchor instanceof SVGElement ? anchor.ownerSVGElement : null;
  const scope = host ?? own?.parentElement ?? null;
  if (!scope) {
    return null;
  }
  // Every outermost SVG that holds marks; nested SVGs are read through their parent.
  const svgs = [...scope.querySelectorAll("svg")].filter(
    (candidate) =>
      !candidate.parentElement?.closest("svg") &&
      markShapes(candidate, selector).length > 0,
  );
  if (svgs.length === 0 && own) {
    svgs.push(own);
  }
  const svg = svgs[0] ?? null;
  const target =
    svgs.length > 1 ? commonAncestor(svgs) : (svg?.parentElement ?? null);
  if (!(svg && target)) {
    return null;
  }
  const union = unionRect(svgs);
  const svgRect = {
    height: union.bottom - union.top,
    left: union.left,
    top: union.top,
    width: union.right - union.left,
  };
  const block = containingBlock(target);
  const blockRect = block?.getBoundingClientRect();
  const left = blockRect
    ? svgRect.left -
      blockRect.left -
      (block?.clientLeft ?? 0) +
      (block?.scrollLeft ?? 0)
    : svgRect.left + window.scrollX;
  const top = blockRect
    ? svgRect.top -
      blockRect.top -
      (block?.clientTop ?? 0) +
      (block?.scrollTop ?? 0)
    : svgRect.top + window.scrollY;
  return {
    height: svgRect.height,
    host: host ?? target,
    offset: { left, top },
    svg,
    svgs,
    target,
    width: svgRect.width,
  };
}

function sameNodes(a: ShaderRevealNodes | null, b: ShaderRevealNodes | null) {
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.svg === b.svg &&
      a.svgs.length === b.svgs.length &&
      a.svgs.every((svg, i) => svg === b.svgs[i]) &&
      a.host === b.host &&
      a.target === b.target &&
      Math.abs(a.width - b.width) < 0.5 &&
      Math.abs(a.height - b.height) < 0.5 &&
      Math.abs(a.offset.left - b.offset.left) < 0.5 &&
      Math.abs(a.offset.top - b.offset.top) < 0.5)
  );
}

/**
 * The same light for any chart: bar, pie, ring, radial, radar, sunburst, gauge, funnel, sankey, heatmap, gantt,
 * choropleth and the cartesian family. Put it among the chart's children; it finds the chart's SVG from where it is
 * placed, sweeps the light across the marks while they first appear, then wakes around the pointer. It needs no chart
 * context. Under reduced motion it draws nothing (unless `still`), off screen it stops, after five seconds without
 * input it rests, and where WebGL is missing it renders nothing so the chart stays as it is.
 */
export function ShaderReveal({
  marks = SHADER_REVEAL_MARKS,
  trackChanges = false,
  seriesColor = "chart-1",
  affect,
  still,
  mode,
  distort = SHADER_REVEAL_DEFAULTS.distort,
  ...props
}: ShaderRevealProps) {
  const motion = useChartMotion();
  const stage = useContext(ShaderStageContext);
  const [anchor, setAnchor] = useState<Element | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [nodes, setNodes] = useState<ShaderRevealNodes | null>(null);
  const [wake, setWake] = useState(1);
  const frontRef = useRef<number | null | undefined>(undefined);
  const sweepRef = useRef<SweepWindow | null>(null);
  const selector = selectorFor(marks, affect);
  const stillShare = stillShareOf(still);
  const sweepMs = Math.max(MIN_SWEEP_MS, motion.reveal.duration * 2000);

  // Find the SVG, and follow it as the chart resizes.
  useLayoutEffect(() => {
    if (!anchor) {
      return;
    }
    const update = () =>
      setNodes((prev) => {
        const next = locateNodes(anchor, selector);
        return sameNodes(prev, next) ? prev : next;
      });
    update();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(update);
    const host = anchor.closest('[data-slot="chart"]');
    if (host) {
      observer.observe(host);
    }
    for (const svg of locateNodes(anchor, selector)?.svgs ?? []) {
      observer.observe(svg);
    }
    return () => observer.disconnect();
  }, [anchor, selector]);

  // The first sweep starts with the chart's own reveal.
  useEffect(() => {
    sweepRef.current = { duration: sweepMs, start: performance.now() };
  }, [sweepMs]);

  useEffect(() => {
    const svg = nodes?.svg;
    if (!(trackChanges && svg) || typeof MutationObserver === "undefined") {
      return;
    }
    const observer = new MutationObserver(() => {
      sweepRef.current = { duration: sweepMs, start: performance.now() };
      setWake((w) => w + 1);
    });
    observer.observe(svg, {
      attributeFilter: ["d", "height", "width", "x", "y", "r", "cx", "cy"],
      attributes: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [trackChanges, nodes?.svg, sweepMs]);

  const onUnavailable = useCallback(() => setUnavailable(true), []);
  const seriesColorFor = useCallback(() => seriesColor, [seriesColor]);
  // Several SVGs: each one's offset in the frame, read live at every mask rebuild.
  const sources = useMemo(() => {
    const svgs = nodes?.svgs ?? [];
    if (svgs.length < 2) {
      return;
    }
    return () => {
      const union = unionRect(svgs);
      return svgs.map((svg, i) => ({
        dx: union.rects[i].left - union.left,
        dy: union.rects[i].top - union.top,
        svg,
      }));
    };
  }, [nodes]);

  const enabled =
    !(unavailable || stage?.disabled) &&
    (stillShare !== undefined || !motion.reduced) &&
    nodes !== null &&
    nodes.width > 0 &&
    nodes.height > 0;

  return (
    <span
      aria-hidden="true"
      data-slot="shader-reveal-anchor"
      hidden
      ref={setAnchor}
    >
      {enabled && nodes ? (
        <ShaderRevealEngine
          {...props}
          capture={resolveCapture(mode, stillShare)}
          distort={distort}
          frontRef={frontRef}
          height={nodes.height}
          host={nodes.host}
          liveMask
          offset={nodes.offset}
          onUnavailable={onUnavailable}
          plotLeft={0}
          plotWidth={nodes.width}
          selector={selector}
          seriesColorFor={seriesColorFor}
          sources={sources}
          still={stillShare}
          svg={nodes.svg}
          sweepRef={sweepRef}
          target={nodes.target}
          wake={wake}
          width={nodes.width}
        />
      ) : null}
    </span>
  );
}

const ShaderStageContext = createContext<{ disabled: boolean } | null>(null);

export interface ShaderStageProps extends ComponentProps<"div"> {
  /** Render the chart plainly, with no shader, even where WebGL is available. Defaults to false. */
  disabled?: boolean;
}

/**
 * An optional `position: relative` wrapper for a chart with a shader reveal; `disabled` turns every reveal inside it
 * off. Capture mode does not need it: the reveal copies the chart's own SVG wherever it sits.
 */
export function ShaderStage({
  disabled = false,
  className,
  children,
  ...props
}: ShaderStageProps) {
  const value = useMemo(() => ({ disabled }), [disabled]);
  return (
    <ShaderStageContext.Provider value={value}>
      <div
        {...props}
        className={cn("relative", className)}
        data-slot="shader-stage"
      >
        {children}
      </div>
    </ShaderStageContext.Provider>
  );
}

/** The enclosing `ShaderStage`, or null. */
export function useShaderStage() {
  return useContext(ShaderStageContext);
}

/** True where the browser can draw HTML into a canvas (`drawElementImage` and `requestPaint`), which capture mode
 * needs. Capture still waits for a first successful paint before it replaces the chart. */
export function supportsHtmlInCanvas(): boolean {
  return (
    typeof CanvasRenderingContext2D !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    "drawElementImage" in CanvasRenderingContext2D.prototype &&
    "requestPaint" in HTMLCanvasElement.prototype
  );
}

export default ChartShaderReveal;
