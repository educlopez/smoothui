import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import baseline from "./catalogue-changelog-baseline.json";

const ROOT = path.resolve(import.meta.dirname, "..");
const DOCS = path.join(ROOT, "apps/docs/content/docs");
const EXAMPLES = path.join(ROOT, "apps/docs/examples");
const COMPONENTS = path.join(ROOT, "packages/smoothui/components");
const TEMPLATES = path.join(ROOT, "packages/smoothui/templates");
const INDEX = path.join(COMPONENTS, "index.ts");
const CHANGELOG = path.join(DOCS, "guides/changelog.mdx");
const INSTALLER = /^installer:\s*([\w-]+)\s*$/m;
const PACKAGE_SECTIONS = ["components", "charts", "primitives"] as const;
const CATALOGUE_SECTIONS = [
  "components",
  "charts",
  "primitives",
  "templates",
] as const;

type CatalogueSection = (typeof CATALOGUE_SECTIONS)[number];

const readMetaPages = (section: string): string[] => {
  const meta = JSON.parse(
    readFileSync(path.join(DOCS, section, "meta.json"), "utf8"),
  ) as { pages: string[] };
  return meta.pages.filter(
    (page) => page !== "index" && !page.startsWith("---"),
  );
};

const readMdxSlugs = (section: string): string[] =>
  readdirSync(path.join(DOCS, section))
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => file.slice(0, -4))
    .sort((left, right) => left.localeCompare(right));

const readInstaller = (section: string, slug: string): string => {
  const source = readFileSync(path.join(DOCS, section, `${slug}.mdx`), "utf8");
  const installer = source.match(INSTALLER)?.[1];
  if (!installer) {
    throw new Error(`${section}/${slug}.mdx is missing installer frontmatter`);
  }
  return installer;
};

export const findCatalogueCompletenessIssues = ({
  changelog,
  examples,
  indexSource,
  installers,
  mdxBySection,
  metaBySection,
  packageFiles,
}: {
  changelog: string;
  examples: ReadonlySet<string>;
  indexSource: string;
  installers?: Partial<Record<CatalogueSection, Record<string, string>>>;
  mdxBySection: Record<CatalogueSection, readonly string[]>;
  metaBySection: Record<CatalogueSection, readonly string[]>;
  packageFiles: ReadonlySet<string>;
}): string[] => {
  const issues: string[] = [];
  const baselineSlugs = baseline.slugs as Record<CatalogueSection, string[]>;

  for (const section of CATALOGUE_SECTIONS) {
    const meta = [...metaBySection[section]].sort((left, right) =>
      left.localeCompare(right),
    );
    const mdx = [...mdxBySection[section]].sort((left, right) =>
      left.localeCompare(right),
    );
    if (meta.join("\0") !== mdx.join("\0")) {
      const missingMdx = meta.filter((slug) => !mdx.includes(slug));
      const missingMeta = mdx.filter((slug) => !meta.includes(slug));
      for (const slug of missingMdx) {
        issues.push(
          `${section}/${slug} is in meta.json but has no ${slug}.mdx page`,
        );
      }
      for (const slug of missingMeta) {
        issues.push(
          `${section}/${slug}.mdx exists but is missing from meta.json`,
        );
      }
    }

    for (const slug of metaBySection[section]) {
      const installer = installers?.[section]?.[slug] ?? slug;
      const example = `${installer}.tsx`;
      if (!examples.has(example)) {
        issues.push(
          `${section}/${slug} is missing apps/docs/examples/${example}`,
        );
      }

      const root =
        section === "templates"
          ? `templates/${installer}`
          : `components/${installer}`;
      for (const file of ["index.tsx", "package.json", "tsconfig.json"]) {
        if (!packageFiles.has(`${root}/${file}`)) {
          issues.push(
            `${section}/${slug} is missing packages/smoothui/${root}/${file}`,
          );
        }
      }

      if (
        section !== "templates" &&
        !indexSource.includes(`"./${installer}"`) &&
        !indexSource.includes(`'./${installer}'`)
      ) {
        issues.push(
          `${section}/${slug} is not exported from packages/smoothui/components/index.ts`,
        );
      }

      const href = `/docs/${section}/${slug}`;
      const known = baselineSlugs[section] ?? [];
      if (!(known.includes(slug) || changelog.includes(href))) {
        issues.push(
          `${section}/${slug} was added after ${baseline.before} and is missing from the website changelog (${href})`,
        );
      }
    }
  }

  return issues;
};

const collectPackageFiles = (): Set<string> => {
  const files = new Set<string>();
  const walk = (dir: string, prefix: string) => {
    if (!existsSync(dir)) {
      return;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relative = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), relative);
      } else {
        files.add(relative);
      }
    }
  };
  walk(COMPONENTS, "components");
  walk(TEMPLATES, "templates");
  return files;
};

const liveInventory = () => {
  const metaBySection = Object.fromEntries(
    CATALOGUE_SECTIONS.map((section) => [section, readMetaPages(section)]),
  ) as Record<CatalogueSection, string[]>;
  const mdxBySection = Object.fromEntries(
    CATALOGUE_SECTIONS.map((section) => [section, readMdxSlugs(section)]),
  ) as Record<CatalogueSection, string[]>;
  const examples = new Set(
    readdirSync(EXAMPLES).filter((file) => file.endsWith(".tsx")),
  );
  const installers = Object.fromEntries(
    CATALOGUE_SECTIONS.map((section) => [
      section,
      Object.fromEntries(
        metaBySection[section].map((slug) => [
          slug,
          readInstaller(section, slug),
        ]),
      ),
    ]),
  ) as Record<CatalogueSection, Record<string, string>>;
  return {
    changelog: readFileSync(CHANGELOG, "utf8"),
    examples,
    indexSource: readFileSync(INDEX, "utf8"),
    installers,
    mdxBySection,
    metaBySection,
    packageFiles: collectPackageFiles(),
  };
};

describe("catalogue completeness", () => {
  it("detects a missing docs page, example, export and changelog link", () => {
    const issues = findCatalogueCompletenessIssues({
      changelog: "no links here",
      examples: new Set(["accordion.tsx"]),
      indexSource: 'export { default as Accordion } from "./accordion";\n',
      mdxBySection: {
        charts: [],
        components: ["accordion", "ember-wave"],
        primitives: ["accordion"],
        templates: [],
      },
      metaBySection: {
        charts: [],
        components: ["ember-wave"],
        primitives: ["accordion"],
        templates: [],
      },
      packageFiles: new Set([
        "components/accordion/index.tsx",
        "components/accordion/package.json",
        "components/accordion/tsconfig.json",
      ]),
    });

    expect(issues).toEqual(
      expect.arrayContaining([
        "components/accordion.mdx exists but is missing from meta.json",
        "components/ember-wave is missing apps/docs/examples/ember-wave.tsx",
        "components/ember-wave is missing packages/smoothui/components/ember-wave/index.tsx",
        "components/ember-wave is not exported from packages/smoothui/components/index.ts",
        "components/ember-wave was added after 2026-12-14 and is missing from the website changelog (/docs/components/ember-wave)",
      ]),
    );
  });

  it("keeps every catalogue entry complete and announced", () => {
    const inventory = liveInventory();
    for (const section of PACKAGE_SECTIONS) {
      for (const slug of inventory.metaBySection[section]) {
        expect(readInstaller(section, slug)).toBe(slug);
      }
    }
    for (const slug of inventory.metaBySection.templates) {
      expect(readInstaller("templates", slug).length).toBeGreaterThan(0);
    }
    expect(findCatalogueCompletenessIssues(inventory)).toEqual([]);
  });
});
