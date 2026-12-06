import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const LIBRARY_ROOT = path.join(REPO_ROOT, "packages/smoothui");
const SCAN_DIRS = ["components", "blocks", "templates"] as const;

const HEIGHT_AUTO_ANIMATION_RE = /\bheight:\s*["']auto["']/;

function collectSourceFiles(dir: string, out: string[] = []): string[] {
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
      collectSourceFiles(full, out);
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

export function findHeightAutoAnimations(source: string): string[] {
  const violations: string[] = [];
  const lines = source.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const trimmed = (lines[i] ?? "").trim();
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("*") ||
      trimmed.startsWith("/*")
    ) {
      continue;
    }
    if (HEIGHT_AUTO_ANIMATION_RE.test(trimmed)) {
      violations.push(
        `line ${i + 1}: height: "auto" animation (use CSS grid gridTemplateRows "0fr" -> "1fr" with a min-h-0 overflow-hidden child or transform)`
      );
    }
  }
  return violations;
}

describe("no height: 'auto' layout animations in SmoothUI library", () => {
  it("flags height: 'auto' animations and allows gridTemplateRows", () => {
    expect(
      findHeightAutoAnimations('animate={{ height: "auto", opacity: 1 }}')
    ).toHaveLength(1);
    expect(
      findHeightAutoAnimations(
        'animate={{ gridTemplateRows: "1fr", opacity: 1 }}'
      )
    ).toEqual([]);
  });

  it("has no height: 'auto' animations across packages/smoothui/{components,blocks,templates}", () => {
    const violations: string[] = [];

    for (const subdir of SCAN_DIRS) {
      const files = collectSourceFiles(path.join(LIBRARY_ROOT, subdir));
      for (const file of files) {
        const source = readFileSync(path.join(LIBRARY_ROOT, file), "utf8");
        for (const issue of findHeightAutoAnimations(source)) {
          violations.push(`${file}:${issue}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
