"use client";

import {
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";

/** A colour as three channels from 0 to 1, ready for a canvas or a shader uniform. */
export type ChartEffectRgb = [number, number, number];

const RGB_FUNCTION = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i;

function parseRgbFunction(value: string): ChartEffectRgb | undefined {
  const match = RGB_FUNCTION.exec(value.trim());
  if (!match) {
    return;
  }
  return [
    Number(match[1]) / 255,
    Number(match[2]) / 255,
    Number(match[3]) / 255,
  ];
}

let probeContext: OffscreenCanvasRenderingContext2D | null | undefined;

/** A 1x1 canvas that turns any CSS colour syntax (oklch, color-mix) into channels. Null where canvas is missing. */
function colourCanvas() {
  if (probeContext !== undefined) {
    return probeContext;
  }
  try {
    probeContext =
      typeof OffscreenCanvas === "undefined"
        ? null
        : new OffscreenCanvas(1, 1).getContext("2d", {
            willReadFrequently: true,
          });
  } catch {
    probeContext = null;
  }
  return probeContext;
}

/** Channels of a CSS colour string as the browser computed it; undefined when it cannot be read. */
export function cssColorToRgb(css: string): ChartEffectRgb | undefined {
  if (!css || css === "none" || css.startsWith("url(")) {
    return;
  }
  const direct = parseRgbFunction(css);
  if (direct) {
    return direct;
  }
  const ctx = colourCanvas();
  if (!ctx) {
    return;
  }
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "transparent";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a > 0 ? [r / 255, g / 255, b / 255] : undefined;
}

const GREY: ChartEffectRgb = [0.5, 0.5, 0.5];

/**
 * Reads chart roles where `element` sits (a scoped theme included) and returns their channels, in order. A role
 * that cannot be read (no stylesheet, no canvas) falls back to the foreground role, then to mid grey, so an effect
 * never paints a colour that did not come from the theme when the theme is there.
 */
export function resolveChartColors(
  element: Element | null,
  colors: readonly ChartColor[],
): ChartEffectRgb[] {
  if (
    !element ||
    typeof document === "undefined" ||
    typeof getComputedStyle !== "function"
  ) {
    return colors.map(() => GREY);
  }
  const probe = document.createElement("span");
  probe.style.display = "none";
  element.append(probe);
  const read = (color: ChartColor) => {
    probe.style.color = chartColorVar(color);
    return cssColorToRgb(getComputedStyle(probe).color);
  };
  const foreground = read("foreground") ?? GREY;
  const out = colors.map((color) => read(color) ?? foreground);
  probe.remove();
  return out;
}

/** CSS `color(srgb ...)` string for a canvas from channels and an alpha, built at run time from a theme colour. */
export function rgbToCanvas([r, g, b]: ChartEffectRgb, alpha = 1): string {
  const to = (v: number) => Math.min(1, Math.max(0, v)).toFixed(4);
  return `color(srgb ${to(r)} ${to(g)} ${to(b)} / ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;
}

/**
 * Calls `onChange` when the theme of the document may have changed (class or style on the root element), so an
 * effect that copied role colours into a canvas or the GPU reads them again.
 */
export function observeThemeChange(onChange: () => void): () => void {
  if (
    typeof MutationObserver === "undefined" ||
    typeof document === "undefined"
  ) {
    return () => undefined;
  }
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["class", "style", "data-theme"],
    attributes: true,
  });
  return () => observer.disconnect();
}
