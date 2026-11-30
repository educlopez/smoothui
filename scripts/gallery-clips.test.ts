import { readdirSync, readFileSync, statSync } from "node:fs";
import clipSlugs from "@docs/lib/gallery-clips.json";
import { getAllThemeNames } from "@docs/lib/registry-themes";
import { expect, test } from "vitest";

const DOCS = new URL("../apps/docs/content/docs/", import.meta.url);
const MEDIA = new URL("../apps/docs/public/catalogue/", import.meta.url);
const SECTION_PAGE = /^(?!index\.mdx$).+\.mdx$/;
const PREVIEW_TAG = /<Preview\s+path="([^"]+)"/g;
const INSTALLER = /^installer:\s*([\w-]+)\s*$/m;

const sectionFiles = (section: string) =>
  readdirSync(new URL(`${section}/`, DOCS)).filter((file) =>
    SECTION_PAGE.test(file)
  );

const readPage = (section: string, file: string) =>
  readFileSync(new URL(`${section}/${file}`, DOCS), "utf8");

test("every published catalogue entry has a poster and a clip", () => {
  // Breadcrumb and Pagination are documented in both sections, but share a demo.
  const expected = [
    ...new Set([
      ...["components", "primitives"].flatMap((section) =>
        sectionFiles(section).map((file) => file.slice(0, -4))
      ),
      ...sectionFiles("blocks").flatMap((file) =>
        Array.from(
          readPage("blocks", file).matchAll(PREVIEW_TAG),
          (match) => `block-${match[1]}`
        )
      ),
      ...sectionFiles("templates").map((file) => {
        const installer = readPage("templates", file).match(INSTALLER)?.[1];
        if (!installer) {
          throw new Error(`Template without an installer: ${file}`);
        }
        return `template-${installer}`;
      }),
      ...getAllThemeNames().map((name) =>
        name === "theme" ? "theme-base" : name
      ),
    ]),
  ].sort();

  expect(clipSlugs).toEqual(expected);

  const files = expected.flatMap((slug) => [`${slug}.mp4`, `${slug}.webp`]);
  expect(readdirSync(MEDIA).sort()).toEqual(files.sort());
  for (const file of files) {
    const asset = statSync(new URL(file, MEDIA));
    if (asset.size === 0) {
      throw new Error(`Empty catalogue asset: ${file}`);
    }
  }
});
