import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { requiresUiSdkInstaller } from "../install-edition";
import { getAllPackageNameMapping, getPackage } from "../package";

const DOCS_ROOT = join(fileURLToPath(import.meta.url), "../../..");
const CONTENT_ROOT = join(DOCS_ROOT, "content");
const PAGE_SOURCE = join(DOCS_ROOT, "app/docs/[...slug]/page.tsx");
const INSTALL_COMMAND = /add\s+@smoothui\/([a-z0-9-]+)/g;
const SLUG_EDITION = /installer === ["'][a-z0-9-]+["']/;

const withDocsCwd = async <T>(run: () => Promise<T>): Promise<T> => {
  const previousCwd = process.cwd();
  process.chdir(DOCS_ROOT);
  try {
    return await run();
  } finally {
    process.chdir(previousCwd);
  }
};

const collectMarkdown = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdown(path));
    } else if (entry.name.endsWith(".mdx") || entry.name.endsWith(".md")) {
      files.push(path);
    }
  }
  return files;
};

describe("install edition", () => {
  it("requires the UI SDK installer only when the default registry item depends on @ui-sdk/react", async () => {
    await withDocsCwd(async () => {
      const [responsive, combobox, select] = await Promise.all([
        getPackage("smoothui/components/responsive-combobox"),
        getPackage("smoothui/components/combobox"),
        getPackage("smoothui/components/select"),
      ]);
      expect(requiresUiSdkInstaller(responsive.dependencies)).toBe(true);
      expect(requiresUiSdkInstaller(combobox.dependencies)).toBe(false);
      expect(requiresUiSdkInstaller(select.dependencies)).toBe(false);
    });
  });

  it("derives the installer edition from registry dependencies", () => {
    const page = readFileSync(PAGE_SOURCE, "utf8");
    expect(
      SLUG_EDITION.test(page),
      "Drive the installer edition from the registry item dependencies. A slug comparison drifts the next time an item ships only as the UI SDK edition.",
    ).toBe(false);
    expect(
      page.includes("requiresUiSdkInstaller(defaultItem?.dependencies)"),
    ).toBe(true);
  });

  it("keeps docs install commands on @smoothui-sdk when the default item is the UI SDK edition", async () => {
    const offenders = await withDocsCwd(async () => {
      const mapping = await getAllPackageNameMapping();
      const required = new Map<string, boolean>();
      const hits: string[] = [];

      for (const file of collectMarkdown(CONTENT_ROOT)) {
        const text = readFileSync(file, "utf8");
        const slugs = [...text.matchAll(INSTALL_COMMAND)].map(
          (match) => match[1] ?? "",
        );
        for (const slug of slugs) {
          if (!required.has(slug)) {
            const packageName = mapping.get(slug);
            if (packageName) {
              const item = await getPackage(packageName);
              required.set(slug, requiresUiSdkInstaller(item.dependencies));
            } else {
              required.set(slug, false);
            }
          }
          if (required.get(slug)) {
            hits.push(`${file}: add @smoothui/${slug}`);
          }
        }
      }

      return hits;
    });

    expect(
      offenders,
      "Use `npx shadcn@latest add @smoothui-sdk/<slug>` when the default registry item depends on @ui-sdk/react.",
    ).toEqual([]);
  });
});
