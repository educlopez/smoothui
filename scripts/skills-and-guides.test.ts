import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  realpathSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

const GUIDE_FILES = [
  "CONTRIBUTING.md",
  ".claude/skills/smoothui-component-craft/SKILL.md",
  ".claude/skills/smoothui-component-craft/references/scaffolding.md",
] as const;

const STALE_PATTERNS: readonly { pattern: RegExp; reason: string }[] = [
  {
    pattern: /@repo\/shadcn-ui\/lib\/utils/,
    reason:
      "use @repo/smoothui-utils for cn() instead of @repo/shadcn-ui/lib/utils",
  },
  {
    pattern: /\bapps\/showcase\b|└── showcase\//,
    reason: "apps/showcase does not exist in this monorepo",
  },
  {
    pattern: /cubic-bezier\(/,
    reason:
      "reference shared constants in packages/smoothui/lib/animation.ts instead of raw cubic-bezier strings",
  },
];

describe("agent skills symlinks and contributor guides", () => {
  it("keeps .opencode/skills entries symlinked to canonical skill folders instead of duplicated", () => {
    const opencodeDir = path.join(REPO_ROOT, ".opencode/skills");
    const canonicalRoots = [
      path.join(REPO_ROOT, ".claude/skills"),
      path.join(REPO_ROOT, ".agents/skills"),
    ];

    const entries = readdirSync(opencodeDir);
    expect(entries.length).toBeGreaterThan(0);

    const problems: string[] = [];
    for (const name of entries) {
      const entryPath = path.join(opencodeDir, name);
      const stat = lstatSync(entryPath);
      const canonical = canonicalRoots
        .map((root) => path.join(root, name))
        .find((candidate) => existsSync(candidate));

      if (!canonical) {
        continue;
      }

      if (!stat.isSymbolicLink()) {
        problems.push(
          `.opencode/skills/${name} is a duplicate directory; symlink it to ${path.relative(opencodeDir, canonical)}`
        );
        continue;
      }

      if (realpathSync(entryPath) !== realpathSync(canonical)) {
        problems.push(
          `.opencode/skills/${name} symlink does not resolve to ${path.relative(REPO_ROOT, canonical)}`
        );
      }
    }

    expect(problems).toEqual([]);
  });

  it("keeps CONTRIBUTING.md and smoothui-component-craft free of stale paths and raw easing guidance", () => {
    const violations: string[] = [];

    for (const relPath of GUIDE_FILES) {
      const text = readFileSync(path.join(REPO_ROOT, relPath), "utf8");
      for (const { pattern, reason } of STALE_PATTERNS) {
        if (pattern.test(text)) {
          violations.push(`${relPath}: ${reason}`);
        }
      }
    }

    for (const relPath of [
      "CONTRIBUTING.md",
      ".claude/skills/smoothui-component-craft/SKILL.md",
    ]) {
      const text = readFileSync(path.join(REPO_ROOT, relPath), "utf8");
      if (!text.includes("capture:posters")) {
        violations.push(
          `${relPath}: missing poster capture step (pnpm capture:posters --force --only <slug>)`
        );
      }
    }

    expect(violations).toEqual([]);
  });
});
