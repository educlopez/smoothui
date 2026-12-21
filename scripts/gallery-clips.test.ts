import { readdirSync, readFileSync, statSync } from "node:fs";
import { GALLERY_ART } from "@docs/examples/shared/gallery-art";
import clipSlugs from "@docs/lib/gallery-clips.json";
import { getAllThemeNames } from "@docs/lib/registry-themes";
import { expect, test } from "vitest";

const DOCS = new URL("../apps/docs/content/docs/", import.meta.url);
const MEDIA = new URL("../apps/docs/public/catalogue/", import.meta.url);
const EXAMPLES = new URL("../apps/docs/examples/", import.meta.url);
const PUBLIC = new URL("../apps/docs/public/", import.meta.url);
const SECTION_PAGE = /^(?!index\.mdx$).+\.mdx$/;
const PREVIEW_TAG = /<Preview\s+path="([^"]+)"/g;
const INSTALLER = /^installer:\s*([\w-]+)\s*$/m;
const FIRST_TRANSITION_ART = /artwork=\{\[\s*"([^"]+)"/;

const sectionFiles = (section: string) =>
  readdirSync(new URL(`${section}/`, DOCS)).filter((file) =>
    SECTION_PAGE.test(file),
  );

const readPage = (section: string, file: string) =>
  readFileSync(new URL(`${section}/${file}`, DOCS), "utf8");

test("each transition demo starts with its own available artwork", () => {
  const sourceByName = new Map(
    Object.entries(GALLERY_ART).map(([name, image]) => [name, image.src]),
  );
  const sources: string[] = [];
  for (const file of readdirSync(EXAMPLES)) {
    if (!file.endsWith("-transition.tsx")) {
      continue;
    }
    const source = readFileSync(new URL(file, EXAMPLES), "utf8");
    if (!source.includes('from "./transition-demo-frame"')) {
      continue;
    }
    const first = source.match(FIRST_TRANSITION_ART)?.[1];
    const src = first && sourceByName.get(first);
    if (!src) {
      throw new Error(`Missing first transition image for ${file}`);
    }
    sources.push(src);
    expect(statSync(new URL(src.slice(1), PUBLIC)).size).toBeGreaterThan(0);
  }
  expect(sources.length).toBeGreaterThan(0);
  expect(new Set(sources).size).toBe(sources.length);
});

test("every published catalogue entry has a poster and recorded entries have a clip", () => {
  // New live demos use static posters until light/dark hover capture is decided.
  const liveOnly = new Set([
    "action-lift",
    "allocation-halo",
    "caffeine-trace",
    "contact-proof",
    "contour-nav",
    "current-card",
    "halftone-upload",
    "ink-filters",
    "letter-silt",
    "perforated-pass",
    "prism-index",
    "receipt-lift",
    "refraction-controls",
    "relay-code",
    "scrub-value",
    "signal-wires",
    "tab-folders",
    "ticker-drop",
    "voice-bloom",
    "voucher-drift",
    "dot-current",
    "fold-tunnel",
    "block-testimonials-4",
  ]);
  for (const slug of liveOnly) {
    const posters = slug.startsWith("block-")
      ? ["desktop", "mobile"].map(
          (size) => new URL(`showcase/${slug.slice(6)}-${size}.webp`, PUBLIC),
        )
      : [
          new URL(
            `../apps/docs/components/gallery/covers/components/${slug}.webp`,
            import.meta.url,
          ),
        ];
    for (const poster of posters) {
      expect(statSync(poster).size).toBeGreaterThan(0);
    }
  }
  // Breadcrumb and Pagination are documented in both sections, but share a demo.
  const expected = [
    ...new Set([
      ...["components", "charts", "primitives"].flatMap((section) =>
        sectionFiles(section).map((file) => file.slice(0, -4)),
      ),
      ...sectionFiles("blocks").flatMap((file) =>
        Array.from(
          readPage("blocks", file).matchAll(PREVIEW_TAG),
          (match) => `block-${match[1]}`,
        ),
      ),
      ...sectionFiles("templates").map((file) => {
        const installer = readPage("templates", file).match(INSTALLER)?.[1];
        if (!installer) {
          throw new Error(`Template without an installer: ${file}`);
        }
        return `template-${installer}`;
      }),
      ...getAllThemeNames().map((name) =>
        name === "theme" ? "theme-base" : name,
      ),
    ]),
  ].sort();

  expect([...liveOnly].every((slug) => expected.includes(slug))).toBe(true);
  const recorded = expected.filter((slug) => !liveOnly.has(slug));
  expect(clipSlugs).toEqual(recorded);

  const files = recorded.flatMap((slug) => [`${slug}.mp4`, `${slug}.webp`]);
  expect(readdirSync(MEDIA).sort()).toEqual(files.sort());
  for (const file of files) {
    const asset = statSync(new URL(file, MEDIA));
    if (asset.size === 0) {
      throw new Error(`Empty catalogue asset: ${file}`);
    }
  }
});
