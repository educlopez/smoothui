import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DARK_SCALE,
  getAllThemeNames,
  getTheme,
  LIGHT_SCALE,
} from "../registry-themes";
import { collectUsedTokens, getTokensItem } from "../registry-tokens";
import { getCustomTheme } from "../studio-preset";

const DECLARATION_REGEX = /(--[\w-]+):\s*([^;]+);/g;
const OKLCH_L_REGEX = /oklch\(([\d.]+)/;

const css = readFileSync(
  join(import.meta.dirname, "../../app/smoothui.css"),
  "utf8",
);

const blockBody = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`smoothui.css has no "${selector} {" block`);
  }
  const end = css.indexOf("\n}", start);
  return css.slice(start, end);
};

const declarations = (body: string): Map<string, string> => {
  const map = new Map<string, string>();
  for (const match of body.matchAll(DECLARATION_REGEX)) {
    map.set(match[1], match[2].trim());
  }
  return map;
};

const root = declarations(blockBody(":root"));
const dark = declarations(blockBody(".dark"));
const themeInline = declarations(blockBody("@theme inline"));

const globalCss = readFileSync(
  join(import.meta.dirname, "../../app/global.css"),
  "utf8",
);
const elevation = (selector: string) => {
  const start = globalCss.indexOf(`\n${selector} {`);
  return declarations(globalCss.slice(start, globalCss.indexOf("\n}", start)));
};

const SPACE = /\s+/g;

describe("installed control geometry", () => {
  it.each([
    ["sui-control-xs", "1.75rem"],
    ["sui-control-sm", "2.25rem"],
    ["sui-control", "2.5rem"],
    ["sui-control-lg", "2.75rem"],
    ["sui-badge-sm", "1rem"],
    ["sui-badge", "1.25rem"],
  ])("pins %s in both the docs and the registry", (name, value) => {
    expect(root.get(`--${name}`)).toBe(value);
    expect(getTokensItem().cssVars?.light?.[name]).toBe(value);
    expect(collectUsedTokens(`h-(--${name})`)).toEqual([name]);
  });

  it("ships the same panel radius and layered action shadow", () => {
    for (const name of ["sui-action-shadow", "sui-panel-radius"]) {
      expect(getTokensItem().cssVars?.light?.[name]).toBe(
        root.get(`--${name}`)?.replace(SPACE, " "),
      );
    }
  });

  it("keeps the light and dark surfaces in sync with the installer", () => {
    for (const mode of ["light", "dark"] as const) {
      const source = mode === "light" ? root : dark;
      const installed = getTheme("theme")?.cssVars?.[mode];
      for (const role of [
        "background",
        "card",
        "foreground",
        "muted-foreground",
        "border",
        "input",
      ]) {
        expect(installed?.[role], `${mode} ${role}`).toBe(
          source.get(`--color-${role}`),
        );
      }
    }
  });
});

const ROLES = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
];

describe("neutral ramp", () => {
  it("registry LIGHT_SCALE equals the :root smooth ramp", () => {
    for (const [step, value] of Object.entries(LIGHT_SCALE)) {
      expect(root.get(`--color-smooth-${step}`), `light ${step}`).toBe(value);
    }
  });

  it("registry DARK_SCALE equals the .dark smooth ramp", () => {
    for (const [step, value] of Object.entries(DARK_SCALE)) {
      expect(dark.get(`--color-smooth-${step}`), `dark ${step}`).toBe(value);
    }
  });

  it("is monotonic in lightness", () => {
    const lightness = (value: string): number =>
      Number(value.match(OKLCH_L_REGEX)?.[1]);
    const light = Object.values(LIGHT_SCALE).map(lightness);
    const darkL = Object.values(DARK_SCALE).map(lightness);
    for (let i = 1; i < light.length; i++) {
      expect(light[i]).toBeLessThan(light[i - 1]);
      expect(darkL[i]).toBeGreaterThan(darkL[i - 1]);
    }
  });
});

describe("semantic roles have one value", () => {
  it("@theme inline points each role at its own variable", () => {
    for (const role of ROLES) {
      expect(themeInline.get(`--color-${role}`), role).toBe(
        `var(--color-${role})`,
      );
    }
  });

  it("each role is defined in both :root and .dark", () => {
    for (const role of ROLES) {
      expect(root.has(`--color-${role}`), `:root ${role}`).toBe(true);
      expect(dark.has(`--color-${role}`), `.dark ${role}`).toBe(true);
    }
  });
});

describe("installable themes", () => {
  it("preserves the palette geometry and elevation in a Studio install", () => {
    const palette = getTheme("theme-candy")?.cssVars;
    const preset = getCustomTheme(
      "theme-custom-s1.candy.16.20.mono.warm",
    )?.cssVars;
    expect(preset?.light?.radius).toBe("1rem");
    expect(preset?.theme?.["font-sans"]).not.toBe(
      palette?.theme?.["font-sans"],
    );
    for (const key of [
      "radius-2xl",
      "radius-3xl",
      "shadow-sm",
      "shadow-md",
      "shadow-lg",
    ]) {
      expect(preset?.theme?.[key]).toBe(palette?.theme?.[key]);
    }
  });

  it("resolves raw colour aliases locally inside a nested dark panel", () => {
    expect(getTokensItem().css?.[":where(.dark:not(:root))"]).toMatchObject({
      "--color-foreground": "var(--foreground)",
      "--color-smooth-900": "var(--smooth-900)",
      "--color-success": "var(--success)",
    });
  });

  it("uses the docs radii and resolves elevation in the active mode", () => {
    const light = elevation(":root");
    const night = elevation(".dark");
    for (const name of getAllThemeNames()) {
      const vars = getTheme(name)?.cssVars;
      for (const size of ["sm", "md", "lg", "xl", "2xl", "3xl"]) {
        const key = `radius-${size}`;
        expect(vars?.theme?.[key], name).toBe(themeInline.get(`--${key}`));
      }
      for (const size of ["sm", "md", "lg"]) {
        const key = `shadow-${size}`;
        expect(vars?.theme?.[key], name).toBe(`var(--sui-${key})`);
        expect(vars?.light?.[`sui-${key}`], name).toBe(
          light.get(`--${key}`)?.replace(SPACE, " "),
        );
        expect(vars?.dark?.[`sui-${key}`], name).toBe(
          night.get(`--${key}`)?.replace(SPACE, " "),
        );
      }
    }
  });

  it("merges the dark overlay selector instead of appending one at-rule per install", () => {
    const overlay = getTokensItem().css?.["@utility overlay-surface"];
    expect(overlay).not.toHaveProperty("@variant dark");
    expect(overlay).toHaveProperty(["&:is(.dark *)", "--overlay"]);
  });

  it("default theme input matches the docs input token", () => {
    const theme = getTheme("theme");
    // Same mix; the registry names the shadcn variable (`--foreground`).
    const toRegistry = (value?: string) =>
      value?.replace("var(--color-foreground)", "var(--foreground)");
    expect(theme?.cssVars?.light?.input).toBe(
      toRegistry(root.get("--color-input")),
    );
    expect(theme?.cssVars?.dark?.input).toBe(
      toRegistry(dark.get("--color-input")),
    );
  });

  it("every theme keeps primary as the soft neutral surface", () => {
    for (const name of getAllThemeNames()) {
      const theme = getTheme(name);
      expect(theme?.cssVars?.light?.primary, name).toBe(LIGHT_SCALE[100]);
      expect(theme?.cssVars?.dark?.primary, name).toBe(DARK_SCALE[100]);
    }
  });
});

describe("chart palette", () => {
  it("registry chart tokens equal smoothui.css in both modes", () => {
    const vars = getTokensItem().cssVars;
    for (let step = 1; step <= 6; step++) {
      const token = `chart-${step}`;
      expect(themeInline.get(`--color-${token}`), token).toBe(
        `var(--color-${token})`,
      );
      expect(vars?.light?.[token], `light ${token}`).toBe(
        root.get(`--color-${token}`),
      );
      expect(vars?.dark?.[token], `dark ${token}`).toBe(
        dark.get(`--color-${token}`),
      );
    }
  });
});
