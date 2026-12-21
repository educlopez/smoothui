import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { docsComponentRedirects } from "../legacy-registry";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
const DOCS_ROOT = path.join(REPO_ROOT, "apps/docs");
const CONTENT_DOCS = path.join(DOCS_ROOT, "content/docs");

const EXCLUDED_DIRS = new Set([".next", "__tests__", "dist", "node_modules"]);
const SOURCE_EXTENSIONS = /\.(?:mdx?|tsx?)$/;
const TEST_FILE = /\.test\.tsx?$/;
const OPEN_FENCE = /^\s*(`{3,}|~{3,})/;
const TRAILING_SLASH = /\/+$/;
const LINK_TARGET =
  /(?:\]\(|href=["'`]|href:\s*["'`]|url:\s*["'`]|to:\s*["'`]|canonical:\s*["'`])(?:https:\/\/smoothui\.dev)?(\/docs?(?:\/[a-z0-9-]+)*\/?)(?=[#?"'`)`\s]|$)/g;
const ABSOLUTE_DOC_URL =
  /https:\/\/smoothui\.dev(\/docs?(?:\/[a-z0-9-]+)*\/?)(?=[#?"'`)`\s.,;]|$)/g;

const walkFiles = (dir: string, out: string[] = []): string[] => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) {
        continue;
      }
      walkFiles(path.join(dir, entry.name), out);
    } else if (
      SOURCE_EXTENSIONS.test(entry.name) &&
      !TEST_FILE.test(entry.name)
    ) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
};

const collectDocRoutes = (): Set<string> => {
  const routes = new Set<string>(["/docs"]);
  for (const file of walkFiles(CONTENT_DOCS)) {
    if (!file.endsWith(".mdx")) {
      continue;
    }
    const rel = path
      .relative(CONTENT_DOCS, file)
      .split(path.sep)
      .join("/")
      .replace(/\.mdx$/, "");
    const route = rel.endsWith("/index")
      ? `/docs/${rel.slice(0, -"/index".length)}`
      : `/docs/${rel}`;
    routes.add(route === "/docs/index" ? "/docs" : route);
  }
  return routes;
};

const listSectionSlugs = (section: string): string[] =>
  readdirSync(path.join(CONTENT_DOCS, section))
    .filter((name) => name.endsWith(".mdx") && name !== "index.mdx")
    .map((name) => name.replace(/\.mdx$/, ""));

const REDIRECT_MAP = new Map(
  docsComponentRedirects().map(({ source, destination }) => [
    source,
    destination,
  ]),
);

const extractLineDocTargets = (line: string): string[] => {
  const targets = new Set<string>();
  for (const regex of [LINK_TARGET, ABSOLUTE_DOC_URL]) {
    regex.lastIndex = 0;
    for (const match of line.matchAll(regex)) {
      const target = match[1]?.replace(TRAILING_SLASH, "");
      if (target) {
        targets.add(target);
      }
    }
  }
  return [...targets];
};

export const findInvalidDocLinks = (
  source: string,
  validRoutes: ReadonlySet<string>,
  redirects: ReadonlyMap<string, string>,
): string[] => {
  const violations: string[] = [];
  let fenceChar: string | null = null;
  let fenceLength = 0;

  for (const [index, line] of source.split("\n").entries()) {
    if (fenceChar) {
      const trimmed = line.trim();
      if (
        trimmed.length >= fenceLength &&
        [...trimmed].every((ch) => ch === fenceChar)
      ) {
        fenceChar = null;
        fenceLength = 0;
      }
      continue;
    }
    const openMatch = OPEN_FENCE.exec(line);
    if (openMatch?.[1]) {
      fenceChar = openMatch[1][0] ?? null;
      fenceLength = openMatch[1].length;
      continue;
    }
    for (const target of extractLineDocTargets(line)) {
      if (target === "/doc" || target.startsWith("/doc/")) {
        violations.push(
          `line ${index + 1}: "${target}" uses the legacy /doc prefix — link directly to a canonical /docs/... page`,
        );
        continue;
      }
      const canonical = redirects.get(target);
      if (canonical) {
        violations.push(
          `line ${index + 1}: "${target}" redirects to "${canonical}" — link directly to "${canonical}"`,
        );
      } else if (!validRoutes.has(target)) {
        violations.push(
          `line ${index + 1}: "${target}" does not match any docs page in apps/docs/content/docs`,
        );
      }
    }
  }

  return violations;
};

describe("docs route integrity", () => {
  const validRoutes = collectDocRoutes();

  it("keeps primitive and component doc slugs disjoint", () => {
    const primitives = new Set(listSectionSlugs("primitives"));
    const components = listSectionSlugs("components");
    const duplicates = components.filter((slug) => primitives.has(slug));
    expect(
      duplicates,
      "A primitive must only be documented under content/docs/primitives, not duplicated under content/docs/components",
    ).toEqual([]);
  });

  it("keeps chart and component doc slugs disjoint", () => {
    const charts = new Set(listSectionSlugs("charts"));
    const duplicates = listSectionSlugs("components").filter((slug) =>
      charts.has(slug),
    );
    expect(
      duplicates,
      "A chart must only be documented under content/docs/charts, not duplicated under content/docs/components",
    ).toEqual([]);
  });

  it("points every configured docs redirect at an existing canonical page", () => {
    const broken = docsComponentRedirects()
      .filter(({ destination }) => !validRoutes.has(destination))
      .map(({ source, destination }) => `${source} -> ${destination}`);
    expect(broken).toEqual([]);
  });

  it("catches broken links, legacy /doc shortcuts, and redirected /docs paths", () => {
    const sample = [
      "See [Accordion](/docs/components/accordion), [MCP](https://smoothui.dev/doc/mcp), [Missing](/docs/guides/does-not-exist), and [Trailing](/docs/guides/trailing-missing/).",
      'const nav = { href: "/docs/components/accordion" };',
      "Canonical: [Accordion](/docs/primitives/accordion).",
      "````mdx",
      "```tsx",
      '<Link href="/docs/components/accordion" />',
      "```",
      "````",
    ].join("\n");

    const found = findInvalidDocLinks(sample, validRoutes, REDIRECT_MAP);
    expect(found).toEqual([
      'line 1: "/docs/components/accordion" redirects to "/docs/primitives/accordion" — link directly to "/docs/primitives/accordion"',
      'line 1: "/doc/mcp" uses the legacy /doc prefix — link directly to a canonical /docs/... page',
      'line 1: "/docs/guides/does-not-exist" does not match any docs page in apps/docs/content/docs',
      'line 1: "/docs/guides/trailing-missing" does not match any docs page in apps/docs/content/docs',
      'line 2: "/docs/components/accordion" redirects to "/docs/primitives/accordion" — link directly to "/docs/primitives/accordion"',
    ]);
  });

  it("has no broken or redirected /docs links across docs content, app, components, registry assets, and README", () => {
    const files = [
      ...walkFiles(path.join(DOCS_ROOT, "content")),
      ...walkFiles(path.join(DOCS_ROOT, "components")),
      ...walkFiles(path.join(DOCS_ROOT, "app")),
      ...walkFiles(path.join(DOCS_ROOT, "registry-assets")),
      path.join(REPO_ROOT, "README.md"),
    ];
    expect(files.length).toBeGreaterThan(200);

    const violations: string[] = [];
    for (const file of files) {
      const rel = path.relative(REPO_ROOT, file).split(path.sep).join("/");
      const found = findInvalidDocLinks(
        readFileSync(file, "utf8"),
        validRoutes,
        REDIRECT_MAP,
      );
      for (const issue of found) {
        violations.push(`${rel}:${issue}`);
      }
    }

    expect(violations).toEqual([]);
  });
});
