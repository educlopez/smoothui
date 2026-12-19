import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { impactRules, repeatSpecs } from "./browser-test-impact.mjs";
import {
  changedFiles,
  planBrowserRuns,
  readSpecs,
} from "./select-browser-tests.mjs";

const knownSpecs = readSpecs();

const planFor = (files, options = {}) =>
  planBrowserRuns({
    baseRef: "develop",
    enforce: true,
    event: "pull_request",
    knownSpecs,
    readDiff: () => files,
    ...options,
  });

test("all mapped and repeat specs exist", () => {
  for (const spec of [
    ...repeatSpecs,
    ...impactRules.flatMap((rule) => rule.specs),
  ]) {
    assert.ok(knownSpecs.includes(spec), `Missing ${spec}`);
  }
});

test("unions component, demo and changed spec matches without duplicates", () => {
  const { actual, repeat } = planFor([
    "packages/smoothui/components/dropdown-menu/dropdown-menu.base.tsx",
    "apps/docs/examples/detent-dial.tsx",
    "tests/browser/interactive-components.spec.ts",
    "apps/docs/examples/canvas/dock.tsx",
  ]);

  assert.equal(actual.mode, "affected");
  assert.deepEqual(actual.specs, [
    "tests/browser/bencho-next-ten.spec.ts",
    "tests/browser/detent-dial-orbit.spec.ts",
    ...repeatSpecs,
  ]);
  assert.deepEqual(repeat, repeatSpecs);
});

test("repeat job only takes the selected subset of its original specs", () => {
  assert.deepEqual(planFor(["apps/docs/examples/dock.tsx"]).repeat, [
    repeatSpecs[0],
  ]);
  assert.deepEqual(planFor(["tests/browser/word-relay.spec.ts"]).repeat, []);
});

test("explicitly unrelated paths do not select tests", () => {
  const plan = planFor(["README.md", "packages/cli/scripts/commands/add.ts"]);
  assert.equal(plan.actual.mode, "none");
  assert.deepEqual(plan.repeat, []);
});

test("unmapped paths, shared inputs and deleted specs force the full suite", () => {
  for (const file of [
    ".github/workflows/test.yml",
    "apps/docs/app/global.css",
    "packages/smoothui/lib/animation.ts",
    "packages/smoothui/components/dock/package.json",
    "pnpm-lock.yaml",
    "playwright.config.ts",
    "README.md.ts",
    "tests/browser/deleted.spec.ts",
    "apps/docs/examples/not-yet-mapped.tsx",
  ]) {
    const plan = planFor([file, "apps/docs/examples/dock.tsx"]);
    assert.equal(plan.actual.mode, "full", file);
    assert.deepEqual(plan.repeat, repeatSpecs);
  }
});

test("a missing mapped spec and an unreadable diff fall back to full", () => {
  const missing = planFor(["apps/docs/examples/dock.tsx"], { knownSpecs: [] });
  assert.equal(missing.actual.mode, "full");
  const unavailable = planFor([], {
    readDiff: () => {
      throw new Error("Missing first parent");
    },
  });
  assert.equal(unavailable.actual.mode, "full");
});

test("shadow mode reports selection but runs both jobs in full", () => {
  const plan = planFor(["README.md"], { enforce: false });
  assert.equal(plan.proposed.mode, "none");
  assert.equal(plan.actual.mode, "full");
  assert.deepEqual(plan.repeat, repeatSpecs);
});

test("main, scheduled and manual runs and ci:full bypass selection", () => {
  for (const options of [
    { baseRef: "main" },
    { event: "schedule" },
    { event: "workflow_dispatch" },
    { forceFull: true },
  ]) {
    const plan = planFor(["README.md"], { ...options, readDiff: assert.fail });
    assert.equal(plan.actual.mode, "full");
    assert.deepEqual(plan.repeat, repeatSpecs);
  }
});

test("diff reports both sides of renames and all paths since the merge base parent", () => {
  const cwd = mkdtempSync(join(tmpdir(), "smoothui-browser-diff-"));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "ignore" });
  try {
    git("init", "-b", "base");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    writeFileSync(join(cwd, "old name.ts"), "old");
    git("add", ".");
    git("commit", "-m", "base");
    git("switch", "-c", "incoming");
    renameSync(join(cwd, "old name.ts"), join(cwd, "new name.ts"));
    git("add", "-A");
    git("commit", "-m", "rename");
    writeFileSync(join(cwd, "other.ts"), "other");
    git("add", ".");
    git("commit", "-m", "new file");
    git("switch", "base");
    git("merge", "--no-ff", "incoming", "-m", "merge");

    assert.deepEqual(changedFiles(cwd), [
      "new name.ts",
      "old name.ts",
      "other.ts",
    ]);
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
