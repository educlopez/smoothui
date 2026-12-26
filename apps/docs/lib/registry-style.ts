/**
 * Registry style helpers — mirror shadcn's base-* vs radix-* convention.
 *
 * Plain `/r/{name}.json` defaults to the Base twin.
 * Style-aware `/r/{style}/{name}.json` picks Base for any `base-*` style and
 * Radix for `radix-*`, `default`, and `new-york`. `aria-*` is React Aria and
 * 404s until an Aria twin exists. Explicit `ui-sdk` requests use a separate
 * compatibility-checked edition without changing these defaults.
 */

export type RegistryPrimitiveStyle = "base" | "radix";

/**
 * Official served `style` names: `default`, `new-york`, and the 8 visual
 * presets for `radix-*` and `base-*`. `aria-*` is not listed — those
 * requests 404 until an Aria twin exists (`isAriaStyle`).
 */
export const KNOWN_REGISTRY_STYLES = [
  "default",
  "new-york",
  "radix-vega",
  "radix-nova",
  "radix-maia",
  "radix-lyra",
  "radix-mira",
  "radix-luma",
  "radix-sera",
  "radix-rhea",
  "base-vega",
  "base-nova",
  "base-maia",
  "base-lyra",
  "base-mira",
  "base-luma",
  "base-sera",
  "base-rhea",
] as const;

export type KnownRegistryStyle = (typeof KNOWN_REGISTRY_STYLES)[number];

/** Styles pre-rendered at build time. Others resolve on demand. */
export const PRERENDERED_REGISTRY_STYLES = [
  "base-nova",
  "radix-nova",
  "new-york",
] as const;

// shadcn expands {style} to new-york-v4 for Tailwind 4 projects whose
// components.json still says new-york. It uses the same Radix primitives.
const RADIX_STYLE_ALIASES = new Set(["default", "new-york", "new-york-v4"]);
export const UI_SDK_REGISTRY_STYLE = "ui-sdk";

export const isUiSdkStyle = (style: string | null | undefined): boolean => {
  const name = style?.toLowerCase();
  return name === UI_SDK_REGISTRY_STYLE || name?.startsWith("ui-sdk-") === true;
};

export const UNSUPPORTED_ARIA_STYLE_ERROR =
  "React Aria styles are not supported yet";

export const isAriaStyle = (style: string | null | undefined): boolean =>
  typeof style === "string" && style.toLowerCase().startsWith("aria-");

/** True for served Base and Radix styles and the opt-in UI SDK edition. */
export const isKnownRegistryStyle = (style: string): boolean => {
  const name = style.toLowerCase();
  if (RADIX_STYLE_ALIASES.has(name)) {
    return true;
  }
  return (
    name.startsWith("base-") || name.startsWith("radix-") || isUiSdkStyle(name)
  );
};

/** Styles whose name starts with `base-` (e.g. base-nova) select Base UI. */
export const isBaseStyle = (style: string | null | undefined): boolean =>
  typeof style === "string" && style.toLowerCase().startsWith("base-");

/**
 * Resolve which twin to ship.
 * - No style (plain `/r/{name}.json`) → base (product default)
 * - Explicit `base-*` → base
 * - `radix-*`, `default`, `new-york` → radix
 */
export const resolvePrimitiveStyle = (
  style: string | null | undefined,
): RegistryPrimitiveStyle => {
  if (style === null || style === undefined || style === "") {
    return "base";
  }
  return isBaseStyle(style) ? "base" : "radix";
};

const REGISTRY_ORIGIN = "https://smoothui.dev/r";

/** Shared items that have no style twin — always the flat URL. */
const STYLELESS_REGISTRY_ITEMS = new Set(["data", "tokens"]);

/**
 * Registry dependency URL for a package short name.
 * Component deps follow the request style (`/r/{style}/{dep}.json`).
 * `data` and `tokens` stay on the flat `/r/{name}.json` URL.
 */
export const registryDependencyUrl = (
  name: string,
  style?: string | null,
): string => {
  if (
    STYLELESS_REGISTRY_ITEMS.has(name) ||
    style === null ||
    style === undefined ||
    style === ""
  ) {
    return `${REGISTRY_ORIGIN}/${name}.json`;
  }

  return `${REGISTRY_ORIGIN}/${style}/${name}.json`;
};

/** Twin source file for a package slug, e.g. checkbox.base.tsx */
export const twinFileName = (
  slug: string,
  primitiveStyle: RegistryPrimitiveStyle,
): string => `${slug}.${primitiveStyle}.tsx`;

/** Detect whether a package dir uses the dual-primitive layout. */
export const isDualPrimitivePackage = (fileNames: string[]): boolean => {
  const hasBase = fileNames.some((name) => name.endsWith(".base.tsx"));
  const hasRadix = fileNames.some((name) => name.endsWith(".radix.tsx"));
  return hasBase && hasRadix;
};
