import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LIBRARY_ROOT = path.resolve(import.meta.dirname, "../packages/smoothui");
const SCAN_DIRS = ["components", "blocks", "templates"] as const;
const EXCLUDED_DIRS = new Set(["dist", "node_modules"]);
const SOURCE_FILE = /\.tsx?$/;
const UNSTABLE_INTL =
  /new Intl\.(?:NumberFormat|DateTimeFormat|RelativeTimeFormat|ListFormat|DisplayNames)\(\s*(?:undefined|["']default["'])?\s*[,)]/g;
const UNSTABLE_TO_LOCALE =
  /\.toLocale(?:String|DateString|TimeString)\(\s*(?:\)|undefined|["']default["'])/g;

export const findUnstableLocaleFormats = (
  files: ReadonlyArray<{ path: string; source: string }>,
): string[] => {
  const issues: string[] = [];
  for (const file of files) {
    for (const match of file.source.matchAll(UNSTABLE_INTL)) {
      issues.push(
        `${file.path} formats with the runtime locale (${match[0].trim()}). Pass an explicit locale such as "en-US" or a locale prop shared by the server and client.`,
      );
    }
    for (const match of file.source.matchAll(UNSTABLE_TO_LOCALE)) {
      issues.push(
        `${file.path} formats with the runtime locale (${match[0].trim()}). Pass an explicit locale such as "en-US" or a locale prop shared by the server and client.`,
      );
    }
  }
  return issues;
};

const walk = (dir: string, files: string[]) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
      continue;
    }
    if (SOURCE_FILE.test(entry.name)) {
      files.push(full);
    }
  }
};

const liveFiles = () => {
  const files: { path: string; source: string }[] = [];
  for (const dir of SCAN_DIRS) {
    const walked: string[] = [];
    walk(path.join(LIBRARY_ROOT, dir), walked);
    for (const full of walked) {
      files.push({
        path: path.relative(LIBRARY_ROOT, full),
        source: readFileSync(full, "utf8"),
      });
    }
  }
  return files;
};

describe("locale-stable formatting", () => {
  it("detects the Digit Roll and Wallet Card runtime-locale formatters", () => {
    expect(
      findUnstableLocaleFormats([
        {
          path: "components/digit-roll/index.tsx",
          source:
            "new Intl.NumberFormat(undefined, {\n  maximumFractionDigits: precision,\n})",
        },
        {
          path: "components/wallet-card/index.tsx",
          source: "const formatter = new Intl.NumberFormat(undefined, {",
        },
        {
          path: "components/github-stars-animation/index.tsx",
          source: "{displayCount.toLocaleString()}",
        },
      ]),
    ).toEqual([
      'components/digit-roll/index.tsx formats with the runtime locale (new Intl.NumberFormat(undefined,). Pass an explicit locale such as "en-US" or a locale prop shared by the server and client.',
      'components/wallet-card/index.tsx formats with the runtime locale (new Intl.NumberFormat(undefined,). Pass an explicit locale such as "en-US" or a locale prop shared by the server and client.',
      'components/github-stars-animation/index.tsx formats with the runtime locale (.toLocaleString()). Pass an explicit locale such as "en-US" or a locale prop shared by the server and client.',
    ]);
  });

  it("keeps library number and date formatting on an explicit locale", () => {
    expect(findUnstableLocaleFormats(liveFiles())).toEqual([]);
  });
});
