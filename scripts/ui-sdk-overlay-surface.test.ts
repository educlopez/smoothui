import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const COMPONENTS_ROOT = path.join(REPO_ROOT, "packages/smoothui/components");

const SURFACE_TOKENS = [
  "overlay-surface",
  "bg-popover",
  "text-popover-foreground",
] as const;

const collectUiSdkPairs = (): Array<{
  baseFile: string;
  sdkFile: string;
  slug: string;
}> =>
  readdirSync(COMPONENTS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const slug = entry.name;
      const dir = path.join(COMPONENTS_ROOT, slug);
      const sdkFile = path.join(dir, `${slug}.ui-sdk.tsx`);
      if (!existsSync(sdkFile)) {
        return [];
      }
      const baseCandidate = path.join(dir, `${slug}.base.tsx`);
      const baseFile = existsSync(baseCandidate)
        ? baseCandidate
        : path.join(dir, "index.tsx");
      return existsSync(baseFile) ? [{ baseFile, sdkFile, slug }] : [];
    })
    .sort((left, right) => left.slug.localeCompare(right.slug));

describe("UI SDK floating surfaces preserve SmoothUI overlay tokens", () => {
  it("keeps overlay-surface, bg-popover, and text-popover-foreground whenever the default twin uses them", () => {
    const pairs = collectUiSdkPairs();
    expect(pairs.length).toBeGreaterThan(30);

    const violations: string[] = [];
    for (const { baseFile, sdkFile, slug } of pairs) {
      const baseSource = readFileSync(baseFile, "utf8");
      const sdkSource = readFileSync(sdkFile, "utf8");
      for (const token of SURFACE_TOKENS) {
        if (baseSource.includes(token) && !sdkSource.includes(token)) {
          violations.push(
            `${slug}/${slug}.ui-sdk.tsx: missing "${token}" present in ${path.basename(baseFile)}`
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
