import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LIBRARY_ROOT = path.resolve(import.meta.dirname, "../packages/smoothui");
const SCAN_DIRS = ["components", "blocks", "templates"] as const;
const EXCLUDED_DIRS = new Set(["__tests__", "dist", "node_modules"]);
const SOURCE_FILE = /\.tsx?$/;
const MOTION_IMPORT = /from\s+["']motion\/react["']/;

/**
 * Files allowed to import `motion/react` without `useReducedMotion`, each with
 * the reason. Keep it short: every rendered animated component must read
 * `useReducedMotion`.
 */
const REDUCED_MOTION_ALLOWLIST: Record<string, string> = {
  "components/ai-core/index.tsx":
    "Exports shared MotionValue amplitude hooks and presets, not rendered motion components.",
};

const FORBIDDEN_PATTERNS: readonly [string, RegExp][] = [
  [
    "string easing (use EASE_OUT, EASE_IN_OUT, or EASE_LINEAR from packages/smoothui/lib/animation.ts)",
    /\bease:\s*["'](?:linear|easeIn|easeOut|easeInOut|circIn|circOut|circInOut|backIn|backOut|backInOut|anticipate)["']/,
  ],
  [
    "transition-all (use state-transition or explicit transition-[...] / transition-colors / transition-transform)",
    /\btransition-all\b/,
  ],
  [
    "scale: 0 entrance (enter from scale >= 0.95 per AGENTS.md)",
    /\bscale:\s*0(?:\s*[,}])/,
  ],
  [
    "template-literal className (merge classes with cn() from @repo/smoothui-utils so consumer overrides win)",
    /\bclassName=\{`/,
  ],
];

const walkLibrarySources = (): string[] => {
  const results: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) {
          continue;
        }
        walk(fullPath);
      } else if (SOURCE_FILE.test(entry.name)) {
        results.push(
          path.relative(LIBRARY_ROOT, fullPath).split(path.sep).join("/")
        );
      }
    }
  };

  for (const sub of SCAN_DIRS) {
    walk(path.join(LIBRARY_ROOT, sub));
  }
  return results.sort((a, b) => a.localeCompare(b));
};

const codeLines = (source: string): [number, string][] =>
  source
    .split("\n")
    .map((line, index): [number, string] => [index + 1, line])
    .filter(([, line]) => {
      const trimmed = line.trim();
      return !(
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("/*")
      );
    });

export const findMotionAndStyleViolations = (
  source: string,
  file = ""
): string[] => {
  const issues: string[] = [];

  for (const [line, text] of codeLines(source)) {
    for (const [label, pattern] of FORBIDDEN_PATTERNS) {
      if (pattern.test(text)) {
        issues.push(`line ${line}: ${label}`);
      }
    }
  }

  if (
    MOTION_IMPORT.test(source) &&
    !source.includes("useReducedMotion") &&
    !REDUCED_MOTION_ALLOWLIST[file]
  ) {
    issues.push(
      'imports "motion/react" without useReducedMotion (respect prefers-reduced-motion per AGENTS.md)'
    );
  }

  return issues;
};

describe("SmoothUI library motion and className guards", () => {
  const sources = walkLibrarySources();

  it("scans components, blocks, and templates", () => {
    expect(sources.length).toBeGreaterThan(250);
    expect(sources).toContain("blocks/faqs/faq-1/index.tsx");
    expect(sources).toContain(
      "components/smooth-button/smooth-button.base.tsx"
    );
    expect(sources).toContain("templates/chat-template/index.tsx");
  });

  it("keeps every reduced-motion allowlist entry justified and in use", () => {
    for (const [file, reason] of Object.entries(REDUCED_MOTION_ALLOWLIST)) {
      expect(reason.length).toBeGreaterThan(10);
      expect(sources).toContain(file);
    }
  });

  it("detects each forbidden form", () => {
    expect(
      findMotionAndStyleViolations('const t = { ease: "easeInOut" };')
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations('const t = { ease: "linear" };')
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations('<div className="transition-all" />')
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations("const initial = { opacity: 0, scale: 0 };")
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations("const el = <div className={`p-2`} />;")
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations('import { motion } from "motion/react";')
    ).toHaveLength(1);
    expect(
      findMotionAndStyleViolations(
        'import { motion, useReducedMotion } from "motion/react";\nconst ok = <div className={cn("state-transition")} />;'
      )
    ).toEqual([]);
  });

  it("has no string easings, transition-all, scale: 0, template classNames, or missing useReducedMotion across packages/smoothui", () => {
    const violations: string[] = [];

    for (const file of sources) {
      const source = readFileSync(path.join(LIBRARY_ROOT, file), "utf8");
      for (const issue of findMotionAndStyleViolations(source, file)) {
        violations.push(`${file}:${issue}`);
      }
    }

    expect(violations).toEqual([]);
  });
});
