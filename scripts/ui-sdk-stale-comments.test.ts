import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const COMPONENTS_ROOT = path.join(REPO_ROOT, "packages/smoothui/components");

const COMMENT_RE = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const STALE_BACKEND_RE =
  /@base-ui\/|@radix-ui\/|\bBase UI\b|\bcmdk\b|\bvaul\b|\bsonner\b|\breact-day-picker\b/;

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

describe("UI SDK adapter comments do not cite replaced backends", () => {
  it("forbids copy-pasted Base UI, cmdk, vaul, sonner, and react-day-picker references in comments", () => {
    const files = collectUiSdkFiles();
    expect(files.length).toBeGreaterThan(30);

    const violations: string[] = [];
    for (const file of files) {
      const source = readFileSync(path.join(COMPONENTS_ROOT, file), "utf8");
      for (const match of source.matchAll(COMMENT_RE)) {
        const [comment] = match;
        const stale = comment.match(STALE_BACKEND_RE);
        if (stale) {
          const line = source.slice(0, match.index).split("\n").length;
          violations.push(
            `${file}:${line}: stale backend reference "${stale[0]}" in comment`,
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
