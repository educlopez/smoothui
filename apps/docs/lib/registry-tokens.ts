import type { RegistryItem } from "shadcn/schema";
import { DARK_SCALE, LIGHT_SCALE } from "./registry-themes";

// The SmoothUI design tokens that components and blocks reach for but that no
// shadcn project has: `brand`, the `smooth-*` neutral ramp, and the DS button
// colour families. They live only in apps/docs/app/smoothui.css, which never
// travels with an install, so 36 shipped items were quietly rendering with
// undefined colours in anyone else's project.
//
// Shipped as one shared item that the affected items depend on, rather than
// inlined into each of the 36, so there is a single definition to keep honest.
//
// `brand` stays SmoothUI pink instead of following the host theme on purpose:
// there is no variable that means "accent" in both worlds. Stock shadcn puts the
// action colour in `--primary` (oklch(0.205 0 0), near-black) and uses `--accent`
// as a hover surface; the SmoothUI themes in registry-themes.ts invert that,
// parking the accent in `--accent`/`--ring` and leaving `--primary` a soft
// neutral. Mapping to either one renders near-white for half the audience. So the
// literal ships as the default and `--brand` is the one-line override.

export const TOKENS_ITEM_NAME = "tokens";

// Raw variables allow Tailwind's h-(--sui-control) syntax to compose with
// consumer className overrides via tailwind-merge. Not colour utilities.
const CONTROL_TOKENS = {
  "sui-action-shadow":
    "inset 0 1px 0 var(--color-btn-sheen), 0 1px 1px oklch(0 0 0 / 0.06), 0 2px 4px oklch(0 0 0 / 0.05)",
  "sui-badge": "1.25rem",
  "sui-badge-sm": "1rem",
  "sui-control": "2.5rem",
  "sui-control-lg": "2.75rem",
  "sui-control-sm": "2.25rem",
  "sui-control-xs": "1.75rem",
  "sui-panel-radius": "calc(var(--radius, 0.625rem) + 2px)",
};

/** Same in light and dark, so a single `@theme` entry carries them. */
const CONSTANT_TOKENS: Record<string, string> = {
  brand: "oklch(0.72 0.2 352.53)",
  "brand-action-ink": "oklch(0.16 0 0)",
  "brand-light": "oklch(0.78 0.15 352.53)",
  "brand-lighter": "oklch(0.85 0.1 352.53)",
  "brand-secondary": "oklch(0.66 0.21 354.31)",
  // Button drop shadow and inner sheen.
  "btn-drop": "rgb(0 0 0 / 0.4)",
  "btn-sheen": "rgb(255 255 255 / 0.2)",
  "destructive-edge": "#f61418",
  "destructive-hover":
    "color-mix(in oklab, var(--color-destructive) 85%, black)",
  "destructive-top": "#fd4b4e",
  // Foreground on brand and destructive fills. White on the brand pink is about
  // 3:1 and is a deliberate brand decision, so the value is pinned.
  "on-brand": "#fff",
  "scan-core": "oklch(0.625565 0.193340 23.02607)",
  "scan-glow": "oklch(0.712800 0.164615 20.81758)",
  "scan-mid": "oklch(0.843381 0.073251 18.71675)",
  "scan-tail": "oklch(0.913253 0.041373 17.93498)",
};

const SMOOTH_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000,
] as const;

/** Flip between modes, so they need a `:root` / `.dark` pair. */
const MODE_TOKENS: Record<string, { dark: string; light: string }> = {
  amber: { dark: "oklch(0.8 0.15 75)", light: "oklch(0.77 0.16 75)" },
  "amber-fg": { dark: "oklch(0.2 0 0)", light: LIGHT_SCALE[1000] },
  "amber-hover": { dark: "oklch(0.85 0.14 72)", light: "oklch(0.71 0.17 70)" },
  "amber-ink": { dark: "oklch(0.8 0.15 75)", light: "oklch(0.5 0.12 75)" },
  // Blue keeps white text (4.7:1), so it holds L 0.56 in both modes.
  blue: { dark: "oklch(0.56 0.2 256)", light: "oklch(0.56 0.2 256)" },
  "blue-fg": { dark: "#fff", light: "#fff" },
  "blue-hover": { dark: "oklch(0.5 0.2 256)", light: "oklch(0.5 0.2 256)" },
  "blue-ink": { dark: "oklch(0.7 0.15 256)", light: "oklch(0.5 0.2 256)" },
  // Text-role inks: coloured text that clears 4.5:1 (fills are too light).
  "brand-ink": {
    dark: "oklch(0.72 0.2 352.53)",
    light: "oklch(0.57 0.22 354)",
  },
  // Chart series palette (chart-1 is the brand pink). Mirrors smoothui.css.
  "chart-1": {
    dark: "var(--color-brand)",
    light: "var(--color-brand-secondary)",
  },
  "chart-2": { dark: "oklch(0.7 0.15 250)", light: "oklch(0.52 0.19 258)" },
  "chart-3": { dark: "oklch(0.8 0.15 72)", light: "oklch(0.68 0.16 58)" },
  "chart-4": { dark: "oklch(0.82 0.1 190)", light: "oklch(0.6 0.1 195)" },
  "chart-5": { dark: "oklch(0.58 0.17 298)", light: "oklch(0.42 0.15 300)" },
  "chart-6": { dark: "oklch(0.9 0.12 125)", light: "oklch(0.5 0.09 140)" },
  // Dark mode lifts the destructive fill for `text-destructive`, so its
  // foreground flips to dark ink (6.3:1 instead of white at 2.9:1).
  "destructive-fg": { dark: "oklch(0.2 0 0)", light: "#fff" },
  "destructive-ink": {
    dark: "oklch(0.704 0.191 22.216)",
    light: "oklch(0.5 0.2 27)",
  },
  green: { dark: "oklch(0.73 0.16 152)", light: "oklch(0.7 0.17 152)" },
  "green-fg": { dark: "oklch(0.2 0 0)", light: LIGHT_SCALE[1000] },
  "green-hover": {
    dark: "oklch(0.79 0.15 152)",
    light: "oklch(0.64 0.18 152)",
  },
  "green-ink": { dark: "oklch(0.73 0.16 152)", light: "oklch(0.5 0.14 152)" },
  // Status roles for badges, alerts and toasts.
  info: { dark: "oklch(0.56 0.2 256)", light: "oklch(0.56 0.2 256)" },
  "info-foreground": { dark: "#fff", light: "#fff" },
  success: { dark: "oklch(0.73 0.16 152)", light: "oklch(0.7 0.17 152)" },
  "success-foreground": { dark: "oklch(0.2 0 0)", light: LIGHT_SCALE[1000] },
  // Switch and slider thumb surface.
  thumb: { dark: "#fff", light: "#fff" },
  warning: { dark: "oklch(0.8 0.15 75)", light: "oklch(0.77 0.16 75)" },
  "warning-foreground": { dark: "oklch(0.2 0 0)", light: LIGHT_SCALE[1000] },
  ...Object.fromEntries(
    SMOOTH_STEPS.map((step) => [
      `smooth-${step}`,
      { dark: DARK_SCALE[step], light: LIGHT_SCALE[step] },
    ]),
  ),
};

/**
 * The inverted grey panel every floating surface wears (popover, menus,
 * select, combobox, command, preview card, toast, tooltip). It re-scopes the
 * roles its children read under both the shadcn names (`--popover`) and the
 * SmoothUI names (`--color-popover`), so it works in any project. Must match
 * `@utility overlay-surface` in apps/docs/app/smoothui.css (tested).
 */
export const OVERLAY_SURFACE: Record<string, unknown> = {
  "--accent": "var(--overlay-raised)",
  "--accent-foreground": "oklch(0.99 0 0)",
  "--amber-ink": "oklch(0.86 0.14 80)",
  "--background": "var(--overlay-raised)",
  "--blue-ink": "oklch(0.8 0.11 256)",
  "--border": "oklch(1 0 0 / 0.1)",
  "--brand-ink": "oklch(0.82 0.13 352.53)",
  "--card": "var(--overlay-raised)",
  "--card-foreground": "var(--overlay-fg)",
  "--color-accent": "var(--accent)",
  "--color-accent-foreground": "var(--accent-foreground)",
  "--color-amber-ink": "var(--amber-ink)",
  "--color-background": "var(--background)",
  "--color-blue-ink": "var(--blue-ink)",
  "--color-border": "var(--border)",
  "--color-brand-ink": "var(--brand-ink)",
  "--color-card": "var(--card)",
  "--color-card-foreground": "var(--card-foreground)",
  "--color-destructive-fg": "var(--destructive-fg)",
  "--color-destructive-ink": "var(--destructive-ink)",
  "--color-foreground": "var(--foreground)",
  "--color-green-ink": "var(--green-ink)",
  "--color-input": "var(--input)",
  "--color-muted": "var(--muted)",
  "--color-muted-foreground": "var(--muted-foreground)",
  "--color-popover": "var(--popover)",
  "--color-popover-foreground": "var(--popover-foreground)",
  "--color-ring": "var(--ring)",
  "--color-secondary": "var(--secondary)",
  "--color-secondary-foreground": "var(--secondary-foreground)",
  "--destructive": "oklch(0.8 0.13 22)",
  "--destructive-fg": "oklch(0.2 0 0)",
  "--destructive-ink": "var(--destructive)",
  "--foreground": "var(--overlay-fg)",
  "--green-ink": "oklch(0.82 0.15 152)",
  "--input": "oklch(1 0 0 / 0.16)",
  "--muted": "var(--overlay-raised)",
  "--muted-foreground": "oklch(0.82 0 0)",
  "--overlay": "var(--color-smooth-950)",
  "--overlay-fg": "oklch(0.97 0 0)",
  "--overlay-raised": "oklch(0.47 0 0)",
  "--popover": "var(--overlay)",
  "--popover-foreground": "var(--overlay-fg)",
  "--ring": "oklch(0.82 0 0)",
  "--secondary": "var(--overlay-raised)",
  "--secondary-foreground": "oklch(0.92 0 0)",
  // shadcn merges nested selectors, but appends a new @variant on every add.
  "&:is(.dark *)": {
    "--overlay": "var(--color-smooth-200)",
    "--overlay-raised": "var(--color-smooth-300)",
    "box-shadow":
      "inset 0 1px 0 oklch(1 0 0 / 0.08), 0 0 0 1px oklch(0 0 0 / 0.5), 0 16px 32px -8px oklch(0 0 0 / 0.6)",
  },
  "box-shadow":
    "inset 0 1px 0 oklch(1 0 0 / 0.08), 0 0 0 1px oklch(0 0 0 / 0.18), 0 4px 8px -4px oklch(0 0 0 / 0.2), 0 16px 32px -8px oklch(0 0 0 / 0.32)",
  "color-scheme": "dark",
};

/**
 * Shared utilities this item ships in its `css` field, so a single installed
 * primitive carries them too. Mirrors the `@utility` blocks in smoothui.css.
 * `focus-ring` is a thin neutral ring (3:1 non-text contrast), 1px on text
 * fields because those show it on click too;
 * `state-transition` is the shared control transition.
 */
export const SHARED_UTILITIES: Record<string, Record<string, unknown>> = {
  "focus-ring": {
    "&:focus-visible": { "@apply ring-2 ring-ring": {} },
    '&:where(input:not([type="checkbox"], [type="radio"], [type="range"]), textarea):focus-visible':
      { "@apply ring-1 ring-ring": {} },
  },
  "focus-ring-within": {
    "&:has(:focus-visible)": { "@apply ring-2 ring-ring": {} },
    '&:has(:where(input:not([type="checkbox"], [type="radio"], [type="range"]), textarea):focus-visible)':
      { "@apply ring-1 ring-ring": {} },
  },
  "overlay-surface": OVERLAY_SURFACE,
  "state-transition": {
    "@apply transition-[background-color,border-color,color,box-shadow] duration-150 ease-out motion-reduce:transition-none":
      {},
  },
};

/** Every token this item declares — used by the CI coverage check. */
export const DECLARED_TOKENS: string[] = [
  ...Object.keys(CONSTANT_TOKENS),
  ...Object.keys(MODE_TOKENS),
];

// Tailwind utility prefixes that take a colour token, so `bg-brand` and
// `from-smooth-200` count as usage just as much as a raw `var(--color-brand)`.
const UTILITY_PREFIXES = [
  "accent",
  "bg",
  "border",
  "caret",
  "decoration",
  "divide",
  "fill",
  "from",
  "outline",
  "ring",
  "shadow",
  "stroke",
  "text",
  "to",
  "via",
];

const tokenUsageRegex = (token: string): RegExp =>
  new RegExp(
    `var\\(\\s*--color-${token}\\s*[,)]|(?<![\\w-])(?:${UTILITY_PREFIXES.join("|")})-${token}(?![\\w-])`,
  );

// Longest first so `brand-secondary` is not reported as `brand`.
const TOKENS_BY_SPECIFICITY = [...DECLARED_TOKENS].sort(
  (a, b) => b.length - a.length,
);

const utilityUsageRegex = (name: string): RegExp =>
  new RegExp(`(?<![\\w-])${name}(?![\\w-])`);

/**
 * Tokens and shared utilities from this item that the given source content
 * actually references. Utilities count, so a primitive that only uses
 * `focus-ring` still pulls the item in.
 */
export const collectUsedTokens = (content: string): string[] => [
  ...Object.keys(CONTROL_TOKENS).filter((token) =>
    content.includes(`--${token})`),
  ),
  ...TOKENS_BY_SPECIFICITY.filter((token) =>
    tokenUsageRegex(token).test(content),
  ),
  ...Object.keys(SHARED_UTILITIES).filter((name) =>
    utilityUsageRegex(name).test(content),
  ),
];

export const getTokensItem = (): RegistryItem => {
  const theme: Record<string, string> = {};

  // `var(--brand, <literal>)` so defining `--brand` anywhere retints every
  // SmoothUI component at once, without touching the installed files.
  for (const [token, value] of Object.entries(CONSTANT_TOKENS)) {
    theme[`color-${token}`] = `var(--${token}, ${value})`;
  }

  // Tailwind v4 needs the utility registered in `@theme` even when the value
  // itself has to change per mode, hence the indirection through the raw var
  // that `light` and `dark` below define.
  const light: Record<string, string> = { ...CONTROL_TOKENS };
  const dark: Record<string, string> = {};

  for (const [token, values] of Object.entries(MODE_TOKENS)) {
    theme[`color-${token}`] = `var(--${token})`;
    light[token] = values.light;
    dark[token] = values.dark;
  }

  // @theme inline utilities resolve locally, but gradients and SVGs read
  // --color-* directly. Rebind those aliases inside dark islands on light pages.
  const nestedDark = Object.fromEntries(
    [
      ...Object.keys(MODE_TOKENS),
      "background",
      "border",
      "card",
      "destructive",
      "foreground",
      "muted",
      "muted-foreground",
      "popover",
      "primary",
    ].map((role) => [`--color-${role}`, `var(--${role})`]),
  );
  nestedDark["--color-destructive-hover"] = theme["color-destructive-hover"];

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    author: "Eduardo Calvo <edu@smoothui.dev>",
    css: {
      ":where(.dark:not(:root))": nestedDark,
      ...Object.fromEntries(
        Object.entries(SHARED_UTILITIES).map(([name, rules]) => [
          `@utility ${name}`,
          rules,
        ]),
      ),
    } as RegistryItem["css"],
    cssVars: { dark, light, theme },
    description:
      "SmoothUI design tokens and shared utilities: the brand accent, the smooth neutral ramp, the button colour families, the focus ring and the state transition that SmoothUI components and blocks reference. Override the accent by defining --brand.",
    name: TOKENS_ITEM_NAME,
    title: "SmoothUI Tokens",
    type: "registry:theme",
  };
};
