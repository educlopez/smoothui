import { afterEach, describe, expect, it, vi } from "vitest";

type ColorsModule = typeof import("../chart-effect-colors");

/** A fresh copy of the module, so its cached probe canvas follows the globals of each test. */
const load = async (): Promise<ColorsModule> => {
  vi.resetModules();
  return await import("../chart-effect-colors");
};

/** An OffscreenCanvas whose 2D context "computes" a colour from a lookup table. */
function stubOffscreenCanvas(table: Record<string, number[]>) {
  class OffscreenCanvasStub {
    getContext() {
      let fill = "";
      return {
        clearRect: () => undefined,
        fillRect: () => undefined,
        get fillStyle() {
          return fill;
        },
        set fillStyle(value: string) {
          fill = value;
        },
        getImageData: () => ({
          data: Uint8ClampedArray.from(table[fill] ?? [0, 0, 0, 0]),
        }),
      };
    }
  }
  vi.stubGlobal("OffscreenCanvas", OffscreenCanvasStub);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("cssColorToRgb", () => {
  it("reads rgb() and rgba() directly", async () => {
    const { cssColorToRgb } = await load();
    expect(cssColorToRgb("rgb(255, 0, 51)")).toEqual([1, 0, 0.2]);
    expect(cssColorToRgb("rgba(0 255 0 / 0.5)")).toEqual([0, 1, 0]);
  });

  it("ignores empty, none and url() values", async () => {
    const { cssColorToRgb } = await load();
    expect(cssColorToRgb("")).toBeUndefined();
    expect(cssColorToRgb("none")).toBeUndefined();
    expect(cssColorToRgb("url(#paint)")).toBeUndefined();
  });

  it("returns undefined for other syntaxes where canvas is missing", async () => {
    const { cssColorToRgb } = await load();
    expect(cssColorToRgb("oklch(0.6 0.2 20)")).toBeUndefined();
  });

  it("resolves any CSS colour through a probe canvas", async () => {
    stubOffscreenCanvas({
      "oklch(0.6 0.2 20)": [255, 0, 0, 255],
      transparent: [0, 0, 0, 0],
    });
    const { cssColorToRgb } = await load();
    expect(cssColorToRgb("oklch(0.6 0.2 20)")).toEqual([1, 0, 0]);
    // A value the canvas rejects keeps the transparent fill.
    expect(cssColorToRgb("not-a-colour")).toBeUndefined();
  });

  it("survives a canvas that throws", async () => {
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        constructor() {
          throw new Error("no canvas");
        }
      },
    );
    const { cssColorToRgb } = await load();
    expect(cssColorToRgb("hsl(0 100% 50%)")).toBeUndefined();
  });
});

describe("resolveChartColors", () => {
  it("returns mid grey for every role without an element", async () => {
    const { resolveChartColors } = await load();
    expect(resolveChartColors(null, ["chart-1", "chart-2"])).toEqual([
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
    ]);
  });

  it("reads the computed colour of each role and cleans up its probe", async () => {
    const { resolveChartColors } = await load();
    const host = document.createElement("div");
    document.body.append(host);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el) => {
      const { color } = (el as HTMLElement).style;
      if (color.includes("chart-1")) {
        return { color: "rgb(255, 0, 0)" } as CSSStyleDeclaration;
      }
      if (color.includes("foreground")) {
        return { color: "rgb(0, 0, 255)" } as CSSStyleDeclaration;
      }
      return { color: "" } as CSSStyleDeclaration;
    });
    // chart-2 cannot be read and falls back to the foreground role.
    expect(resolveChartColors(host, ["chart-1", "chart-2"])).toEqual([
      [1, 0, 0],
      [0, 0, 1],
    ]);
    expect(host.children).toHaveLength(0);
    host.remove();
  });

  it("falls back to grey when even the foreground cannot be read", async () => {
    const { resolveChartColors } = await load();
    const host = document.createElement("div");
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      color: "",
    } as CSSStyleDeclaration);
    expect(resolveChartColors(host, ["chart-3"])).toEqual([[0.5, 0.5, 0.5]]);
  });
});

describe("rgbToCanvas", () => {
  it("writes clamped channels and alpha as color(srgb)", async () => {
    const { rgbToCanvas } = await load();
    expect(rgbToCanvas([1, 0.5, 0])).toBe(
      "color(srgb 1.0000 0.5000 0.0000 / 1.000)",
    );
    expect(rgbToCanvas([2, -1, 0.25], 1.5)).toBe(
      "color(srgb 1.0000 0.0000 0.2500 / 1.000)",
    );
    expect(rgbToCanvas([0, 0, 0], -1)).toBe(
      "color(srgb 0.0000 0.0000 0.0000 / 0.000)",
    );
  });
});

describe("observeThemeChange", () => {
  it("calls back when the root class changes and stops after cleanup", async () => {
    const { observeThemeChange } = await load();
    const onChange = vi.fn();
    const stop = observeThemeChange(onChange);
    document.documentElement.setAttribute("data-theme", "dark");
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    document.documentElement.setAttribute("data-theme", "light");
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);
    document.documentElement.removeAttribute("data-theme");
  });

  it("is a no-op without MutationObserver", async () => {
    vi.stubGlobal("MutationObserver", undefined);
    const { observeThemeChange } = await load();
    const stop = observeThemeChange(vi.fn());
    expect(stop()).toBeUndefined();
  });
});
