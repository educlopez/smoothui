import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LIBRARY_ROOT = path.resolve(import.meta.dirname, "../packages/smoothui");
const SCAN_DIRS = ["components", "blocks", "templates"] as const;
const SOURCE_FILE = /\.tsx$/;
const OUTLINE_REMOVED = /(?<![\w-])outline-(?:none|hidden|0)\b/;
const FOCUS_REPLACEMENT =
  /(?<![\w-])(?:focus-ring(?:-within)?|focus-visible:(?:ring|border|outline-(?!none|hidden|0))|focus-within:|focus:(?:ring|border|outline-(?!none|hidden|0)))/;
const NEARBY_REPLACEMENT = /(?:peer-focus-visible:|focus-within:)/;
const FOCUSABLE_TAG =
  /^(?:button|input|textarea|select|a|summary|Button|SmoothButton)$/;
const FOCUSABLE_ROLE =
  /\brole=["'](?:button|link|checkbox|radio|switch|tab|menuitem|option|slider|application|textbox)["']/;

/**
 * Opening tags that can take keyboard focus. `#290` removed `outline` on these
 * and left no `focus-visible` ring in the same tag.
 */
const openingTags = (source: string): string[] => {
  const tags: string[] = [];
  let index = 0;
  while (index < source.length) {
    const start = source.indexOf("<", index);
    if (
      start === -1 ||
      source[start + 1] === "/" ||
      source[start + 1] === "!"
    ) {
      index = start === -1 ? source.length : start + 1;
      continue;
    }
    const name = /^<([A-Za-z][\w.]*)/.exec(source.slice(start));
    if (!name) {
      index = start + 1;
      continue;
    }
    let cursor = start + name[0].length;
    let brace = 0;
    let quote: string | null = null;
    for (; cursor < source.length; cursor += 1) {
      const char = source[cursor];
      const next = source[cursor + 1];
      if (quote) {
        if (char === "\\") {
          cursor += 1;
        } else if (char === quote) {
          quote = null;
        }
        continue;
      }
      if (char === "/" && next === "/") {
        const newline = source.indexOf("\n", cursor);
        cursor = newline === -1 ? source.length : newline;
        continue;
      }
      if (char === "/" && next === "*") {
        const end = source.indexOf("*/", cursor + 2);
        cursor = end === -1 ? source.length : end + 1;
        continue;
      }
      if (char === '"' || char === "'" || char === "`") {
        quote = char;
      } else if (char === "{") {
        brace += 1;
      } else if (char === "}") {
        brace -= 1;
      } else if (char === ">" && brace === 0) {
        cursor += 1;
        break;
      }
    }
    tags.push(source.slice(start, cursor));
    index = cursor;
  }
  return tags;
};

const isFocusable = (tag: string): boolean => {
  const name = /^<([A-Za-z][\w.]*)/.exec(tag)?.[1] ?? "";
  const local = name.split(".").at(-1) ?? name;
  return (
    FOCUSABLE_TAG.test(local) ||
    FOCUSABLE_ROLE.test(tag) ||
    /\btabIndex=\{?-?\d+\}?/.test(tag)
  );
};

const walkSources = (): string[] => {
  const results: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "__tests__" && entry.name !== "node_modules") {
          walk(fullPath);
        }
      } else if (SOURCE_FILE.test(entry.name)) {
        results.push(fullPath);
      }
    }
  };
  for (const sub of SCAN_DIRS) {
    walk(path.join(LIBRARY_ROOT, sub));
  }
  return results.sort((left, right) => left.localeCompare(right));
};

const relative = (file: string) =>
  path.relative(LIBRARY_ROOT, file).split(path.sep).join("/");

describe("visible keyboard focus", () => {
  it("rejects a focusable tag that removes its outline without a focus replacement on the same tag", () => {
    const violations: string[] = [];
    for (const file of walkSources()) {
      const source = readFileSync(file, "utf8");
      for (const tag of openingTags(source)) {
        if (!(isFocusable(tag) && OUTLINE_REMOVED.test(tag))) {
          continue;
        }
        if (FOCUS_REPLACEMENT.test(tag)) {
          continue;
        }
        const at = source.indexOf(tag);
        const around = source.slice(
          Math.max(0, at - 400),
          Math.min(source.length, at + tag.length + 500),
        );
        if (NEARBY_REPLACEMENT.test(around)) {
          continue;
        }
        const preview = tag.replace(/\s+/g, " ").slice(0, 160);
        violations.push(
          `${relative(file)}: focusable element removes its outline without focus-ring, focus-visible, focus-within, or focus: on the same tag (${preview})`,
        );
      }
    }

    expect(violations).toEqual([]);
  });
});

describe("disabled controls keep a cursor", () => {
  it.each([
    "components/ai-branch/index.tsx",
    "components/magnetic-button/index.tsx",
    "components/magnetic-button/magnetic-button.ui-sdk.tsx",
  ])(
    "%s uses disabled:cursor-not-allowed instead of disabled:pointer-events-none",
    (file) => {
      const source = readFileSync(path.join(LIBRARY_ROOT, file), "utf8");
      expect(source).not.toContain("disabled:pointer-events-none");
      expect(source).toContain("disabled:cursor-not-allowed");
    },
  );
});
