import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const LIBRARY_ROOT = path.join(REPO_ROOT, "packages/smoothui");
const SCAN_DIRS = ["components", "blocks", "templates"] as const;

const LOCAL_USE_HOVER_CAPABLE_RE =
  /\b(?:function\s+useHoverCapable|(?:const|let|var)\s+useHoverCapable\s*=)/;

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

describe("shared hooks single source of truth", () => {
  it("forbids local copies of useHoverCapable outside packages/smoothui/hooks", () => {
    const violations: string[] = [];

    for (const subdir of SCAN_DIRS) {
      const files = collectSourceFiles(path.join(LIBRARY_ROOT, subdir));
      for (const file of files) {
        const source = readFileSync(path.join(LIBRARY_ROOT, file), "utf8");
        const lines = source.split("\n");
        for (let i = 0; i < lines.length; i++) {
          if (LOCAL_USE_HOVER_CAPABLE_RE.test(lines[i] ?? "")) {
            violations.push(
              `${file}:line ${i + 1}: duplicate local useHoverCapable (import from "../../hooks/use-hover-capable")`
            );
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
