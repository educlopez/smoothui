import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DOCS_ROOT = join(import.meta.dirname, "../../content/docs");
const GUIDE_IMPORT = /from ["']@\/components\/smoothui\/([^"']+)["']/g;
const INSTALL_COMMAND = /(?:smoothui-cli|shadcn)@latest add ([^"]+)"/g;
const COMPONENTS_ROOT = join(
  import.meta.dirname,
  "../../../../packages/smoothui/components",
);

const walkMarkdown = (dir: string): string[] => {
  const files: string[] = [];

  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walkMarkdown(fullPath));
      continue;
    }
    if (entry.endsWith(".md") || entry.endsWith(".mdx")) {
      files.push(fullPath);
    }
  }

  return files;
};

describe("docs package references", () => {
  it("installs each framework example's imports by their registry slugs", () => {
    const slugs = new Set(readdirSync(COMPONENTS_ROOT));
    for (const guide of [
      "astro",
      "nextjs",
      "remix",
      "tanstack-start",
      "vite",
    ]) {
      const source = readFileSync(
        join(DOCS_ROOT, "guides", `${guide}.mdx`),
        "utf8",
      );
      const imports = Array.from(
        source.matchAll(GUIDE_IMPORT),
        ([, slug]) => slug,
      );
      const commands = Array.from(source.matchAll(INSTALL_COMMAND));
      expect(imports.length, guide).toBeGreaterThan(0);
      expect(commands.length, guide).toBeGreaterThan(0);
      for (const slug of imports) {
        expect(slugs.has(slug), `${guide}: ${slug}`).toBe(true);
        for (const [command, args] of commands) {
          const item = command.startsWith("shadcn")
            ? `@smoothui/${slug}`
            : slug;
          expect(args.split(" "), `${guide}: ${command}`).toContain(item);
        }
      }
    }
  });

  it("does not tell people to install packages that are not in the registry", () => {
    const forbidden = ["@smoothui/hero-section", "@smoothui/lib"];
    const hits: string[] = [];

    for (const file of walkMarkdown(DOCS_ROOT)) {
      const source = readFileSync(file, "utf-8");
      for (const name of forbidden) {
        if (source.includes(name)) {
          hits.push(`${file}: ${name}`);
        }
      }
    }

    expect(hits).toEqual([]);
  });
});
