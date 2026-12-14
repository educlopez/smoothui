import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const COMPONENTS_ROOT = path.join(REPO_ROOT, "packages/smoothui/components");

const FOREIGN_SELECTOR_RE =
  /\[(?:cmdk-[a-z-]+|vaul-[a-z-]+|data-radix-[a-z-]+)\]/;

const collectUiSdkFiles = (): string[] =>
  readdirSync(COMPONENTS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const dir = path.join(COMPONENTS_ROOT, entry.name);
      return readdirSync(dir)
        .filter((name) => name.endsWith(".ui-sdk.tsx"))
        .map((name) => path.join(entry.name, name));
    })
    .sort();

describe("UI SDK adapters omit dead selectors from other backends", () => {
  it("forbids cmdk, vaul, and radix attribute selectors in *.ui-sdk.tsx files", () => {
    const files = collectUiSdkFiles();
    expect(files.length).toBeGreaterThan(30);

    const violations: string[] = [];
    for (const file of files) {
      const lines = readFileSync(
        path.join(COMPONENTS_ROOT, file),
        "utf8"
      ).split("\n");
      for (const [index, line] of lines.entries()) {
        const match = line.match(FOREIGN_SELECTOR_RE);
        if (match) {
          violations.push(
            `${file}:${index + 1}: stale backend selector ${match[0]} does not match @ui-sdk/react parts`
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
