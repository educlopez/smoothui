import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIMITIVES_INVENTORY } from "../apps/docs/lib/primitives-inventory";

const LIBRARY_ROOT = path.resolve(import.meta.dirname, "../packages/smoothui");
const COMPONENTS = path.join(LIBRARY_ROOT, "components");
const LIBRARY_DIRS = ["components", "blocks", "templates"] as const;

/** Hardcoded colours that bypass SmoothUI design tokens. */
const FORBIDDEN: readonly [string, RegExp][] = [
  ["hex colour", /#[0-9a-fA-F]{3,8}\b/],
  ["rgb/rgba function", /\brgba?\(/],
  ["bg-white", /(?<![\w-])(?:[\w[\]:-]+:)?bg-white\b/],
  ["text-white", /(?<![\w-])(?:[\w[\]:-]+:)?text-white\b/],
  ["border-white", /(?<![\w-])(?:[\w[\]:-]+:)?border-white\b/],
  [
    "Tailwind palette colour",
    /(?<![\w-])(?:[\w[\]:-]+:)?(?:bg|text|border|ring|from|to|via|fill|stroke|outline)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d+/,
  ],
];

/**
 * Primitives must carry zero hardcoded colours.
 */
const PRIMITIVE_ALLOWLIST: Record<string, string> = {};

/**
 * Non-primitive library files allowed to carry raw colours, each with an
 * explicit, reviewer-auditable justification (WebGL/2D canvas shaders, CSS
 * alpha masks, photorealistic skeuomorphic objects, media scrims, or
 * third-party brand SVGs).
 */
const LIBRARY_ALLOWLIST: Record<string, string> = {
  // WebGL / 2D Canvas / shader visualisers
  "blocks/headers/header-1/index.tsx":
    "Default shader palette prop passed to AnimatedGradient/Silk WebGL canvas",

  // Third-party brand SVGs
  "blocks/headers/header-2/index.tsx":
    "Official GSAP brand logo SVG green (#0ae448) and card elevation shadows",
  "blocks/shared/logos.tsx":
    "Third-party brand wordmark SVGs preserving official brand colours",
  "components/agent-avatar/index.tsx":
    "2D canvas dark backdrop fill for generative pixel-avatar renderer",

  // Dark scrim overlays on top of photography/video where white ink is required in all themes
  "components/apple-invites/index.tsx":
    "White overlay text guaranteed readable over dark photo scrim in both light and dark modes",
  "components/arcade-pixel/index.tsx":
    "2D canvas sprite pixel colours and CRT scanline overlay gradients",
  "components/aurora-curtain/index.tsx":
    "2D canvas black clear fill for additive aurora shader",

  // Skeuomorphic / physical object simulations
  "components/book/index.tsx":
    "Physical 3D book cover spine sheen and paper page drop shadows",
  "components/breakable-vinyl/index.tsx":
    "Physical black vinyl record grooves, specular sheen, and drop shadows",
  "components/dither-chart/index.tsx":
    "2D canvas fallback ink colour when computed CSS colour is unavailable",

  // CSS alpha masks and optical specular shaders
  "components/dynamic-island/press-glow.tsx":
    "Multi-stop spectral glow ring palettes for day/night ambience",
  "components/expandable-cards/index.tsx":
    "White overlay text and play glyph over full-bleed photography cards",
  "components/folder-reveal/index.tsx":
    "Physical manila/paper folder crease inset shadows",
  "components/glow-hover-card/index.tsx":
    "CSS radial-gradient alpha mask (#000 -> transparent) controlling visibility, not paint",
  "components/gooey-popover/index.tsx":
    "Inverted dark gooey SVG filter surface requiring light ink inside the metaball",
  "components/gravity-stars/index.tsx":
    "2D canvas radial starfield gradients requiring numeric RGBA channels",
  "components/grid-loader/index.tsx":
    "Hardware LED colour preset table (amber, blue, green, red, white)",
  "components/holographic-foil/index.tsx":
    "Dark foil card substrate and iridescent specular border highlights",
  "components/hover-expand/index.tsx":
    "White caption ink over dark bottom photo gradient scrim",
  "components/image-generation-panel/index.tsx":
    "White media overlay controls over generated photography canvas",
  "components/job-listing-component/index.tsx":
    "Sample employer brand SVG logos (Supabase, etc.) in demo listing data",
  "components/liquid-metal/index.tsx":
    "Metallic conic-gradient specular finish presets (chrome, gold, titanium, oil)",
  "components/mac-terminal/index.tsx":
    "Authentic macOS terminal dark chrome and ANSI syntax palette",
  "components/orb/index.tsx":
    "Default shader palette prop passed to WebGL orb shader",
  "components/peelable-sticker/index.tsx":
    "Physical paper sticker curl shadow and adhesive peel lighting",
  "components/photo-stack/index.tsx":
    "White Polaroid frame border and white caption over dark photo bottom scrim",
  "components/pixel-brush-canvas/index.tsx":
    "Drawing canvas grid stroke and user-selectable paint swatch palette",
  "components/pixel-flow-field/index.tsx":
    "2D canvas particle field fill and sampler pixel colours",
  "components/progressive-blur/index.tsx":
    "CSS mask-image alpha gradient stops (rgb(0 0 0) -> transparent), not visible paint",
  "components/ransom-note/index.tsx":
    "Physical magazine/newsprint paper cutout background swatches",
  "components/rich-popover/index.tsx":
    "Dark media preview card with brand YouTube badge and light ink",
  "components/scroll-image-reveal/index.tsx":
    "CSS mask-image blind gradient stops (#000 -> transparent), not visible paint",
  "components/theme-toggle/index.tsx":
    "Celestial sun/moon sky gradient and star highlights representing light/dark modes",
  "components/tilt-card/index.tsx":
    "Optical white specular glare highlight over tilted card surface",
  "components/video-modal/index.tsx":
    "White video player scrubber and transport controls over dark video frame",
  "components/wallet-card/index.tsx":
    "Physical credit card metallic EMV chip SVG and embossed card foil",
};

const primitiveSources = (): string[] =>
  PRIMITIVES_INVENTORY.flatMap((item) => {
    const dir = path.join(COMPONENTS, item.slug);
    try {
      return readdirSync(dir)
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => `${item.slug}/${name}`);
    } catch {
      return [];
    }
  });

function collectLibrarySources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === "__tests__" ||
      entry.name === "dist"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectLibrarySources(full, out);
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.endsWith(".test.tsx")
    ) {
      out.push(path.relative(LIBRARY_ROOT, full));
    }
  }
  return out;
}

/** Lines of a source file outside comments, with their 1-based numbers. */
const codeLines = (source: string): [number, string][] =>
  source
    .split("\n")
    .map((line, index): [number, string] => [index + 1, line])
    .filter(
      ([, line]) =>
        !(
          line.trim().startsWith("//") ||
          line.trim().startsWith("*") ||
          line.trim().startsWith("/*")
        )
    );

export const findHardcodedColors = (source: string): string[] =>
  codeLines(source).flatMap(([line, text]) =>
    FORBIDDEN.filter(([, pattern]) => pattern.test(text)).map(
      ([label]) => `line ${line}: ${label}`
    )
  );

describe("hardcoded colours in SmoothUI library", () => {
  const primitives = primitiveSources();
  const librarySources = LIBRARY_DIRS.flatMap((sub) =>
    collectLibrarySources(path.join(LIBRARY_ROOT, sub))
  );

  it("scans primitives, non-primitive components, blocks, and templates", () => {
    expect(primitives.length).toBeGreaterThan(40);
    expect(primitives).toContain("smooth-button/smooth-button.base.tsx");
    expect(primitives).toContain("switch/switch.radix.tsx");
    expect(librarySources.length).toBeGreaterThan(150);
    expect(librarySources).toContain("blocks/headers/header-5/index.tsx");
    expect(librarySources).toContain("blocks/pricing/pricing-1/index.tsx");
    expect(librarySources).toContain("templates/chat-template/chat-thread.tsx");
  });

  it("detects each forbidden form", () => {
    expect(findHardcodedColors('const c = "bg-[#fd4b4e]";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "shadow-[0_0_#000]";')).not.toEqual(
      []
    );
    expect(findHardcodedColors('const c = "rgba(0,0,0,0.4)";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "dark:bg-white";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "text-white";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "border-white/25";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "bg-zinc-950";')).not.toEqual([]);
    expect(findHardcodedColors('const c = "text-emerald-500";')).not.toEqual(
      []
    );
    expect(
      findHardcodedColors('const c = "bg-thumb text-on-brand bg-success/15";')
    ).toEqual([]);
  });

  it("keeps every allowlist entry justified, present, and still needed", () => {
    for (const [file, reason] of Object.entries(PRIMITIVE_ALLOWLIST)) {
      expect(reason.length).toBeGreaterThan(10);
      expect(primitives).toContain(file);
    }
    for (const [file, reason] of Object.entries(LIBRARY_ALLOWLIST)) {
      expect(reason.length).toBeGreaterThan(15);
      expect(librarySources).toContain(file);
      const found = findHardcodedColors(
        readFileSync(path.join(LIBRARY_ROOT, file), "utf8")
      );
      expect(found.length).toBeGreaterThan(0);
    }
  });

  it.each(primitives)("primitive %s has no hardcoded colour", (file) => {
    if (PRIMITIVE_ALLOWLIST[file]) {
      return;
    }
    const found = findHardcodedColors(
      readFileSync(path.join(COMPONENTS, file), "utf8")
    );
    expect(found).toEqual([]);
  });

  it("has no unallowlisted hardcoded colours across components, blocks, and templates", () => {
    const violations: string[] = [];

    for (const file of librarySources) {
      if (LIBRARY_ALLOWLIST[file]) {
        continue;
      }
      const found = findHardcodedColors(
        readFileSync(path.join(LIBRARY_ROOT, file), "utf8")
      );
      for (const issue of found) {
        violations.push(`${file}:${issue}`);
      }
    }

    expect(violations).toEqual([]);
  });
});
