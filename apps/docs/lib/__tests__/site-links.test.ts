import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { views } from "../component-filters";
import { SITE_SECTIONS } from "../site-links";

const DOCS = path.resolve(import.meta.dirname, "../..");
const CONTENT = path.join(DOCS, "content/docs");
const SEPARATOR = /^---(?:\[[^\]]*\])?(.*?)---$/;
const BLOCK_TITLE = /^title: (.*) Blocks$/m;

const byName = (a: string, b: string) => a.localeCompare(b);

const links = SITE_SECTIONS.flatMap(({ featured = [], href, more = [] }) => [
  ...(href ? [{ external: false, href }] : []),
  ...featured,
  ...more,
]);
const internal = links
  .filter(({ external }) => !external)
  .map(({ href }) => new URL(href, "https://smoothui.dev"));

const { pages } = JSON.parse(
  readFileSync(path.join(CONTENT, "components/meta.json"), "utf8"),
) as { pages: string[] };
const categories: Record<string, string[]> = {
  "/docs/blocks": readdirSync(path.join(CONTENT, "blocks"))
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .flatMap(
      (file) =>
        readFileSync(path.join(CONTENT, "blocks", file), "utf8").match(
          BLOCK_TITLE,
        )?.[1] ?? [],
    ),
  "/docs/components": [
    ...views,
    ...pages.flatMap((page) => page.match(SEPARATOR)?.[1] ?? []),
  ],
};

describe("site navigation", () => {
  it("links every entry once", () => {
    const hrefs = links.map(({ href }) => href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("points at pages that exist", () => {
    const missing = internal
      .map(({ pathname }) => pathname)
      .filter((pathname) => {
        const doc = path.join(DOCS, "content", pathname);
        return ![
          `${doc}.mdx`,
          path.join(doc, "index.mdx"),
          ...["", "(home)", "(studio)"].map((group) =>
            path.join(DOCS, "app", group, pathname, "page.tsx"),
          ),
        ].some((file) => existsSync(file));
      });
    expect(missing).toEqual([]);
  });

  it("filters by categories that exist", () => {
    const unknown = internal
      .filter(({ searchParams }) => searchParams.has("category"))
      .filter(
        ({ pathname, searchParams }) =>
          !categories[pathname]?.includes(searchParams.get("category") ?? ""),
      )
      .map(({ href }) => href);
    expect(unknown).toEqual([]);
  });

  it("offers every type of block", () => {
    const offered = internal
      .filter(({ pathname }) => pathname === "/docs/blocks")
      .flatMap(({ searchParams }) => searchParams.get("category") ?? []);
    expect(offered.toSorted(byName)).toEqual(
      categories["/docs/blocks"].toSorted(byName),
    );
  });
});
