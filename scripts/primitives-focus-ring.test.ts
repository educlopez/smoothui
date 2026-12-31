import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIMITIVES_INVENTORY } from "../apps/docs/lib/primitives-inventory";
import { SHARED_UTILITIES } from "../apps/docs/lib/registry-tokens";
import {
  contrast,
  linearRgb,
  luminance,
} from "../packages/smoothui/test-utils/contrast";

const ROOT = path.resolve(import.meta.dirname, "..");
const COMPONENTS = path.join(ROOT, "packages/smoothui/components");
const css = readFileSync(path.join(ROOT, "apps/docs/app/smoothui.css"), "utf8");

/** Every file that carried its own focus recipe when the utility was introduced. */
const RING_CONSUMERS = [
  "checkbox-group/checkbox-group.base.tsx",
  "checkbox-group/checkbox-group.radix.tsx",
  "checkbox/checkbox.base.tsx",
  "checkbox/checkbox.radix.tsx",
  "field/index.tsx",
  "input/index.tsx",
  "number-field/number-field.base.tsx",
  "number-field/number-field.radix.tsx",
  "otp-field/otp-field.base.tsx",
  "otp-field/otp-field.radix.tsx",
  "radio-group/radio-group.base.tsx",
  "radio-group/radio-group.radix.tsx",
  "select/index.tsx",
  "slider/slider.radix.tsx",
  "switch/switch.base.tsx",
  "switch/switch.radix.tsx",
  "textarea/index.tsx",
  "toast/index.tsx",
  "toggle-group/toggle-group.radix.tsx",
  "toggle/toggle.base.tsx",
  "toggle/toggle.radix.tsx",
  "toolbar/toolbar.base.tsx",
  "toolbar/toolbar.radix.tsx",
] as const;

/** Source files of every primitive in the inventory. */
const primitiveSources = (): string[] =>
  PRIMITIVES_INVENTORY.flatMap((item) => {
    try {
      return readdirSync(path.join(COMPONENTS, item.slug))
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => `${item.slug}/${name}`);
    } catch {
      return [];
    }
  });

/** The slider Base thumb owns a nested focusable, so it uses the `-within` form. */
const RING_WITHIN_CONSUMERS = ["slider/slider.base.tsx"] as const;

const LITERAL_RECIPE = /focus-visible:ring-\[3px\]/;
const WITHIN_RECIPE = /has-\[:focus-visible\]:ring-\[3px\]/;
/** Ring colour with its alpha; a bare `ring-ring` is solid. */
const RING_ALPHA = /ring-ring(?:\/(\d+))?/;

const read = (file: string) =>
  readFileSync(path.join(COMPONENTS, file), "utf8");

const utilityBlock = (name: string): string => {
  const start = css.indexOf(`@utility ${name} {`);
  if (start === -1) {
    throw new Error(`@utility ${name} not found`);
  }
  return css.slice(start, css.indexOf("\n}", start));
};

describe("shared focus ring utility", () => {
  it("leaves no primitive with the literal 3px recipe", () => {
    const sources = primitiveSources();
    expect(sources.length).toBeGreaterThan(40);
    const offenders = sources.filter((file) => LITERAL_RECIPE.test(read(file)));
    expect(offenders).toEqual([]);
  });

  it("defines the utility in the theme css and in the registry item", () => {
    expect(css).toContain("@utility focus-ring {");
    expect(css).toContain("@utility focus-ring-within {");
    expect(SHARED_UTILITIES["focus-ring"]).toBeDefined();
    expect(SHARED_UTILITIES["focus-ring-within"]).toBeDefined();
  });

  it("keeps the registry definition in step with the css definition", () => {
    for (const name of ["focus-ring", "focus-ring-within"]) {
      const registry = JSON.stringify(SHARED_UTILITIES[name]);
      const applied = Array.from(
        utilityBlock(name).matchAll(/@apply ([^;]+);/g),
        ([, classes]) => classes,
      );
      expect(applied).toEqual(["ring-2 ring-ring", "ring-1 ring-ring"]);
      for (const classes of applied) {
        expect(registry).toContain(`@apply ${classes}`);
      }
    }
  });

  it.each(RING_CONSUMERS)(
    "%s uses the utility, not the literal recipe",
    (file) => {
      const source = read(file);
      expect(source).toMatch(/(?<![\w-])focus-ring(?![\w-])/);
      expect(source).not.toMatch(LITERAL_RECIPE);
    },
  );

  it.each(RING_WITHIN_CONSUMERS)("%s uses the within form", (file) => {
    const source = read(file);
    expect(source).toContain("focus-ring-within");
    expect(source).not.toMatch(WITHIN_RECIPE);
    expect(source).not.toMatch(LITERAL_RECIPE);
  });
});

// Composite all three sRGB channels: the focus ink and canvas are tinted.
const MIN_NON_TEXT_CONTRAST = 3;

const ruleBody = (selector: string): string => {
  const start = css.indexOf(`\n${selector} {`);
  return css.slice(start, css.indexOf("\n}", start));
};

const ALIAS = /^var\(--color-([\w-]+)\)$/;
const color = (body: string, token: string) => {
  const visited = new Set<string>();
  let name = token;
  while (!visited.has(name)) {
    visited.add(name);
    const declaration = new RegExp(`--color-${name}:\\s*([^;]+);`);
    const value = (body.match(declaration) ??
      ruleBody(":root").match(declaration))?.[1].trim();
    if (!value) {
      throw new Error(`Missing color: ${name}`);
    }
    const alias = value.match(ALIAS)?.[1];
    if (!alias) {
      return linearRgb(value);
    }
    name = alias;
  }
  throw new Error(`Circular color: ${name}`);
};

const encode = (linear: number): number =>
  linear <= 0.003_130_8 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
const decode = (channel: number): number =>
  channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const blendedContrast = (body: string, alpha: number): number => {
  const ring = color(body, "ring");
  const page = color(body, "background");
  const blended = ring.map((channel, i) =>
    decode(alpha * encode(channel) + (1 - alpha) * encode(page[i])),
  );
  return contrast(luminance(blended), luminance(page));
};

describe("focus ring contrast over the page background", () => {
  const alphaOf = (name: string) =>
    Number(utilityBlock(name).match(RING_ALPHA)?.[1] ?? 100) / 100;
  const alpha = alphaOf("focus-ring");

  it.each([
    [":root", "light"],
    [".dark", "dark"],
  ])("reaches 3:1 in %s (%s)", (selector) => {
    const body = ruleBody(selector);
    const ratio = blendedContrast(body, alpha);
    expect(ratio).toBeGreaterThanOrEqual(MIN_NON_TEXT_CONTRAST);
  });

  it("would fail at 50% alpha, so the ring has to stay solid", () => {
    const light = ruleBody(":root");
    const old = blendedContrast(light, 0.5);
    expect(old).toBeLessThan(MIN_NON_TEXT_CONTRAST);
  });

  it("applies the same alpha to the within form", () => {
    expect(alphaOf("focus-ring-within")).toBe(alpha);
  });
});
