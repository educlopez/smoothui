import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { impactRules, repeatSpecs } from "./browser-test-impact.mjs";
import {
  balanceFiles,
  collectCases,
  verifyShardCases,
} from "./ci/run-timed-chromium-shard.mjs";
import {
  changedFiles,
  isVersionBump,
  planBrowserRuns,
  readSpecs,
} from "./select-browser-tests.mjs";

const knownSpecs = readSpecs();
const componentFolder = /^packages\/smoothui\/components\/([a-z0-9-]+)\/$/;

const planFor = (files, options = {}) =>
  planBrowserRuns({
    baseRef: "develop",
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

test("a mapped component lists every spec that opens it", () => {
  const roles = /getByRole\(\s*"[a-z]+"|haspopup="[a-z]+"/g;
  const sources = knownSpecs.map((spec) => ({
    source: readFileSync(spec, "utf8").replace(roles, ""),
    spec,
  }));
  for (const { paths, specs } of impactRules) {
    const slug = componentFolder.exec(paths[0])?.[1];
    if (!slug) {
      continue;
    }
    const mention = new RegExp(`["'\`/]${slug}["'\`?#/]`);
    for (const { source, spec } of sources) {
      if (mention.test(source)) {
        assert.ok(specs.includes(spec), `${slug} is missing ${spec}`);
      }
    }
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
    "tests/browser/docs-index-layout.spec.ts",
    ...repeatSpecs,
  ]);
  assert.deepEqual(repeat, repeatSpecs);
});

test("an isolated component runs only its related specs by default", () => {
  const plan = planFor([
    "packages/smoothui/components/pocket-cards/index.tsx",
    "apps/docs/examples/pocket-cards.tsx",
  ]);
  assert.equal(plan.actual.mode, "affected");
  assert.deepEqual(plan.actual.specs, [
    "tests/browser/bencho-next-ten.spec.ts",
    "tests/browser/mobile-interactions.spec.ts",
  ]);
  assert.deepEqual(plan.repeat, []);
});

test("only affected runs that do not exercise landing use two workers", () => {
  assert.equal(planFor(["apps/docs/examples/dock.tsx"]).workers, 2);
  assert.equal(planFor(["apps/docs/examples/barcode-scan.tsx"]).workers, 1);
  assert.equal(planFor(["apps/docs/app/global.css"]).workers, 1);
});

test("dashboard code and artwork run only the dashboard and catalogue specs", () => {
  const plan = planFor([
    "packages/smoothui/templates/dashboard-template/dashboard-shell.tsx",
    "apps/docs/public/showcase/dashboard-template-mobile.webp",
    "apps/docs/public/catalogue/template-dashboard-template.mp4",
  ]);
  assert.equal(plan.actual.mode, "affected");
  assert.deepEqual(plan.actual.specs, [
    "tests/browser/dashboard-template.spec.ts",
    "tests/browser/docs-index-layout.spec.ts",
  ]);
  assert.equal(plan.shards.length, 1);
});

test("full smoke on pull requests is split across four serial runners", () => {
  for (const baseRef of ["develop", "main"]) {
    const plan = planFor(["apps/docs/app/global.css"], { baseRef });
    assert.equal(plan.actual.mode, "full");
    assert.deepEqual(plan.shards, [
      { index: 1, total: 4 },
      { index: 2, total: 4 },
      { index: 3, total: 4 },
      { index: 4, total: 4 },
    ]);
    assert.equal(plan.workers, 1);
  }
});

test("manual timed trial only changes a full workflow dispatch", () => {
  const options = { event: "workflow_dispatch", timedTrial: true };
  assert.equal(planFor([], options).actual.mode, "full");
  assert.equal(planFor([], options).shards.length, 4);
  assert.equal(planFor([], { ...options, timedTrial: false }).shards.length, 1);
  assert.equal(planFor([], { ...options, event: "schedule" }).shards.length, 1);
});

test("timed shards assign every actual Playwright file once, including new files", () => {
  const files = new Map([
    ["landing.spec.ts", ["landing-1:chromium", "landing-2:chromium"]],
    ["portfolio.spec.ts", ["portfolio:chromium"]],
    ["new.spec.ts", ["new:chromium"]],
    ["docs.spec.ts", ["docs:chromium"]],
  ]);
  const timings = {
    "docs.spec.ts": 20,
    "landing.spec.ts": 100,
    "portfolio.spec.ts": 80,
    "removed.spec.ts": 2000,
  };
  const shards = balanceFiles(files, timings, 2);
  assert.deepEqual(
    balanceFiles(files, timings, 4).map((shard) => shard.files.length),
    [1, 1, 1, 1],
  );
  assert.deepEqual(
    shards.flatMap((shard) => shard.files).sort(),
    [...files.keys()].sort(),
  );
  assert.deepEqual(
    shards.map((shard) => shard.milliseconds),
    [120, 160],
  );
  assert.equal(
    verifyShardCases(
      files,
      shards[0].files,
      new Map(shards[0].files.map((file) => [file, files.get(file)])),
    ),
    3,
  );
  assert.throws(() => verifyShardCases(files, shards[0].files, new Map()), {
    message: "Playwright test-list mismatch: expected 3 cases, found 0",
  });
});

test("Playwright collection follows nested suites, using exact case and project identifiers", () => {
  const report = {
    suites: [
      {
        suites: [
          {
            specs: [
              {
                file: "nested/example.spec.ts",
                id: "case",
                tests: [{ projectId: "chromium" }],
              },
            ],
          },
        ],
      },
    ],
  };
  assert.deepEqual(
    [...collectCases(report)],
    [["nested/example.spec.ts", ["case:chromium"]]],
  );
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

test("observation still runs all specs for a partial selection", () => {
  const plan = planFor(["apps/docs/examples/dock.tsx"], {
    selection: "observe",
  });
  assert.equal(plan.proposed.mode, "affected");
  assert.equal(plan.actual.mode, "full");
  assert.deepEqual(plan.repeat, repeatSpecs);
  assert.equal(plan.workers, 1);
});

test("internal prose and media provenance can skip both browser jobs without opt-in", () => {
  const plan = planFor(
    [
      "README.md",
      "docs/contributing/media-collection.md",
      "docs/contributing/media-provenance/classic-sounds.md",
      "docs/contributing/media-provenance/scenes-before-expansion.txt",
      "docs/contributing/media-provenance/troupe-import.json",
    ],
    { selection: "observe" },
  );
  assert.equal(plan.proposed.mode, "none");
  assert.equal(plan.actual.mode, "none");
  assert.deepEqual(plan.repeat, []);
});

test("guides and blog posts run only the specs that render them", () => {
  for (const baseRef of ["develop", "main"]) {
    const guide = planFor(["apps/docs/content/docs/guides/mcp.mdx"], {
      baseRef,
    });
    assert.equal(guide.actual.mode, "affected");
    assert.equal(guide.actual.specs.length, 3);
    assert.deepEqual(guide.repeat, []);
    const post = planFor(["apps/docs/content/blog/new-post.mdx"], { baseRef });
    assert.equal(post.actual.mode, "affected");
    assert.ok(
      post.actual.specs.includes("tests/browser/blog-cover-artwork.spec.ts"),
    );
  }
});

test("a generated release PR skips Chromium, a real manifest change does not", () => {
  const files = [
    ".release-please-manifest.json",
    "packages/smoothui/CHANGELOG.md",
    "packages/smoothui/package.json",
  ];
  const options = { baseRef: "main" };
  assert.equal(
    planFor(files, { ...options, versionBump: () => true }).actual.mode,
    "none",
  );
  assert.equal(
    planFor(files, { ...options, versionBump: () => false }).actual.mode,
    "full",
  );
});

test("published content and unrecognized contributor paths cannot skip Chromium", () => {
  for (const file of [
    "apps/docs/content/docs/components/dock.mdx",
    "docs/contributing/build.ts",
    "docs/contributing/media-provenance/tool.mjs",
    "docs/contributing/media-outside-provenance.json",
    "docs/contributing-assets/README.md",
  ]) {
    const plan = planFor(["README.md", file], { selection: "observe" });
    assert.equal(plan.actual.mode, "full", file);
  }
});

test("scheduled and manual runs and ci:full bypass selection serially", () => {
  for (const options of [
    { event: "schedule" },
    { event: "workflow_dispatch" },
    { forceFull: true },
    { selection: "full" },
    { selection: "unknown-policy" },
  ]) {
    const plan = planFor(["README.md"], { ...options, readDiff: assert.fail });
    assert.equal(plan.actual.mode, "full");
    assert.deepEqual(plan.repeat, repeatSpecs);
    assert.equal(plan.workers, 1);
    assert.deepEqual(plan.shards, [{ index: 1, total: 1 }]);
  }
});

test("only a lone version change counts as a version bump", () => {
  const cwd = mkdtempSync(join(tmpdir(), "smoothui-version-bump-"));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "ignore" });
  const file = "pkg/package.json";
  const commit = (manifest) => {
    writeFileSync(join(cwd, file), JSON.stringify(manifest));
    git("add", ".");
    git("commit", "--allow-empty", "-m", "change");
  };
  try {
    git("init", "-b", "base");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    mkdirSync(join(cwd, "pkg"));
    commit({ name: "a", version: "1.0.0" });
    assert.equal(isVersionBump(file, cwd), false);
    commit({ name: "a", version: "1.1.0" });
    assert.equal(isVersionBump(file, cwd), true);
    commit({ dependencies: { b: "1" }, name: "a", version: "1.2.0" });
    assert.equal(isVersionBump(file, cwd), false);
    commit({ dependencies: { b: "1" }, name: "a", version: "1.2.0" });
    assert.equal(isVersionBump(file, cwd), false);
  } finally {
    rmSync(cwd, { force: true, recursive: true });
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
