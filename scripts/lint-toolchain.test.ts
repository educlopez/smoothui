import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");
const ESLINT_CONFIG =
  /^(?:\.eslintrc(?:\..+)?|eslint\.config\.(?:js|cjs|mjs|ts)|.eslintignore)$/;
const DISABLE_TOKEN = ["eslint", "disable"].join("-");
const ESLINT_DISABLE = new RegExp(
  `\\b${DISABLE_TOKEN}(?:-next-line|-line)?\\b`,
);
const SKIP_DIRS = new Set([
  ".git",
  ".next",
  ".source",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
]);
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/;

const walk = (dir: string, files: string[]) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
      continue;
    }
    files.push(full);
  }
};

export const findEslintResidue = ({
  files,
  lintScript,
  rootFiles,
}: {
  files: ReadonlyArray<{ path: string; source: string }>;
  lintScript: string;
  rootFiles: readonly string[];
}): string[] => {
  const issues: string[] = [];

  for (const name of rootFiles) {
    if (ESLINT_CONFIG.test(name)) {
      issues.push(
        `${name} is leftover ESLint config. Delete it and keep linting on oxlint (.oxlintrc.json) plus Biome.`,
      );
    }
  }

  if (!rootFiles.includes(".oxlintrc.json")) {
    issues.push("Missing .oxlintrc.json. Restore the oxlint config.");
  }
  if (!rootFiles.includes(".oxfmtrc.json")) {
    issues.push("Missing .oxfmtrc.json. Restore the oxfmt config.");
  }

  if (!lintScript.includes("oxlint")) {
    issues.push(
      'package.json "lint" must run oxlint (`bun lint --flavor=oxlint`). Do not restore ESLint or Ultracite as the lint command.',
    );
  }
  if (/\beslint\b/.test(lintScript) || /\bultracite\b/.test(lintScript)) {
    issues.push(
      'package.json "lint" still calls ESLint or Ultracite. Use `bun lint --no-script --flavor=oxlint . && biome lint .`.',
    );
  }

  for (const file of files) {
    if (ESLINT_DISABLE.test(file.source)) {
      issues.push(
        `${file.path} still has an ${DISABLE_TOKEN} comment. Replace it with biome-ignore or oxlint-disable and name the reason.`,
      );
    }
  }

  return issues;
};

const liveFiles = () => {
  const files: { path: string; source: string }[] = [];
  const walked: string[] = [];
  walk(ROOT, walked);
  for (const full of walked) {
    if (!SOURCE_FILE.test(full)) {
      continue;
    }
    files.push({
      path: path.relative(ROOT, full),
      source: readFileSync(full, "utf8"),
    });
  }
  return files;
};

describe("lint toolchain", () => {
  it("detects leftover ESLint config, scripts and disable comments", () => {
    expect(
      findEslintResidue({
        files: [
          {
            path: "packages/smoothui/components/gantt-chart/gantt-chart.tsx",
            source: `// ${DISABLE_TOKEN}-next-line react-hooks/exhaustive-deps\n`,
          },
        ],
        lintScript: "ultracite check",
        rootFiles: [".eslintrc.json", ".oxfmtrc.json"],
      }),
    ).toEqual(
      expect.arrayContaining([
        ".eslintrc.json is leftover ESLint config. Delete it and keep linting on oxlint (.oxlintrc.json) plus Biome.",
        "Missing .oxlintrc.json. Restore the oxlint config.",
        'package.json "lint" must run oxlint (`bun lint --flavor=oxlint`). Do not restore ESLint or Ultracite as the lint command.',
        'package.json "lint" still calls ESLint or Ultracite. Use `bun lint --no-script --flavor=oxlint . && biome lint .`.',
        `packages/smoothui/components/gantt-chart/gantt-chart.tsx still has an ${DISABLE_TOKEN} comment. Replace it with biome-ignore or oxlint-disable and name the reason.`,
      ]),
    );
  });

  it("keeps the repo on oxlint, oxfmt and Biome", () => {
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT, "package.json"), "utf8"),
    ) as {
      scripts: { lint: string };
    };
    expect(
      findEslintResidue({
        files: liveFiles(),
        lintScript: pkg.scripts.lint,
        rootFiles: readdirSync(ROOT),
      }),
    ).toEqual([]);
    expect(existsSync(path.join(ROOT, ".oxlintrc.json"))).toBe(true);
    expect(existsSync(path.join(ROOT, ".oxfmtrc.json"))).toBe(true);
  });
});
