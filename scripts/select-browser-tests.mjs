import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  impactRules,
  internalDocs,
  repeatSpecs,
  unrelatedPaths,
} from "./browser-test-impact.mjs";

const fullShards = 4;
const browserDir = "tests/browser";
const specName = /^[a-z0-9-]+\.spec\.ts$/;

export const readSpecs = () =>
  readdirSync(browserDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && specName.test(entry.name))
    .map((entry) => `${browserDir}/${entry.name}`)
    .sort();

const matches = (file, path) =>
  path.endsWith("/") ? file.startsWith(path) : file === path;

const fullPlan = (reason) => ({ mode: "full", reason, specs: [] });

export const isIntegrationPR = ({ baseRef, event }) =>
  event === "pull_request" && (baseRef === "develop" || baseRef === "main");

// True only when `version` is the single difference in a package manifest.
export const isVersionBump = (file, cwd) => {
  if (!file.endsWith("/package.json")) {
    return false;
  }
  try {
    const [before, after] = ["HEAD^1", "HEAD"].map((ref) =>
      JSON.parse(
        execFileSync("git", ["show", `${ref}:${file}`], {
          cwd,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }),
      ),
    );
    return (
      before.version !== after.version &&
      JSON.stringify({ ...before, version: after.version }) ===
        JSON.stringify(after)
    );
  } catch {
    return false;
  }
};

export const selectSpecs = ({
  files,
  knownSpecs,
  versionBump = isVersionBump,
}) => {
  const available = new Set(knownSpecs);
  const selected = new Set();

  for (const file of files) {
    if (available.has(file)) {
      selected.add(file);
      continue;
    }

    if (versionBump(file)) {
      continue;
    }

    if (file === "package.json" || file.endsWith("/package.json")) {
      return fullPlan("Package manifest changed");
    }

    const matchingRules = impactRules.filter(({ paths }) =>
      paths.some((path) => matches(file, path)),
    );
    if (matchingRules.length === 0) {
      if (
        unrelatedPaths.some((path) => matches(file, path)) ||
        internalDocs.some((pattern) => pattern.test(file))
      ) {
        continue;
      }
      return fullPlan("Unmapped or shared path");
    }

    for (const { specs } of matchingRules) {
      for (const spec of specs) {
        if (!available.has(spec)) {
          return fullPlan("Mapped spec missing");
        }
        selected.add(spec);
      }
    }
  }

  return {
    mode: selected.size > 0 ? "affected" : "none",
    reason:
      selected.size > 0
        ? "Mapped paths and changed specs"
        : "No browser impact",
    specs: [...selected].sort(),
  };
};

export const changedFiles = (cwd) =>
  execFileSync(
    "git",
    ["diff", "--name-only", "-z", "--no-renames", "HEAD^1", "HEAD", "--"],
    {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    },
  )
    .split("\0")
    .filter(Boolean);

export const planBrowserRuns = ({
  baseRef,
  event,
  forceFull,
  selection = "affected",
  timedTrial = false,
  readDiff = changedFiles,
  knownSpecs,
  versionBump,
}) => {
  const integrationPR = isIntegrationPR({ baseRef, event });
  let proposed = fullPlan("Not a pull request to develop or main");
  const allowSelection = selection === "affected" || selection === "observe";
  if (integrationPR) {
    if (!allowSelection) {
      proposed = fullPlan("Repository full-suite override");
    } else if (forceFull) {
      proposed = fullPlan("ci:full label");
    } else {
      try {
        proposed = selectSpecs({
          files: readDiff(),
          knownSpecs,
          versionBump,
        });
      } catch {
        proposed = fullPlan("Could not read the PR merge diff");
      }
    }
  }

  const actual =
    selection === "observe" && proposed.mode === "affected"
      ? fullPlan("Observation override")
      : proposed;
  const shardCount =
    actual.mode === "full" &&
    ((timedTrial && event === "workflow_dispatch") ||
      (integrationPR && !forceFull && allowSelection))
      ? fullShards
      : 1;
  return {
    actual,
    proposed,
    repeat:
      actual.mode === "full"
        ? repeatSpecs
        : repeatSpecs.filter((spec) => actual.specs.includes(spec)),
    shards: Array.from({ length: shardCount }, (_, index) => ({
      index: index + 1,
      total: shardCount,
    })),
    workers:
      actual.mode === "affected" &&
      !actual.specs.includes("tests/browser/landing-playground.spec.ts")
        ? 2
        : 1,
  };
};

const describe = (plan) =>
  plan.mode === "affected"
    ? plan.specs.map((spec) => `\`${spec}\``).join(", ")
    : plan.mode;

const main = () => {
  const { actual, proposed, repeat, shards, workers } = planBrowserRuns({
    baseRef: process.env.GITHUB_BASE_REF,
    event: process.env.GITHUB_EVENT_NAME,
    forceFull: process.env.CI_FULL === "true",
    knownSpecs: readSpecs(),
    selection: process.env.BROWSER_TEST_SELECTION || undefined,
    timedTrial: process.env.BROWSER_TIMED_TRIAL === "true",
  });
  const lines = [
    "### Chromium test selection",
    `- Would run: ${describe(proposed)} (${proposed.reason})`,
    `- Running: ${describe(actual)} (${actual.reason})`,
    `- Smoke: ${actual.mode === "none" ? "none" : `${shards.length} runner(s), ${workers} worker(s) per runner`}`,
    `- Repeat: ${repeat.length ? repeat.map((spec) => `\`${spec}\``).join(", ") : "none"}`,
    "",
  ];

  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `mode=${actual.mode}\nspecs=${actual.specs.join(" ")}\nrepeat=${repeat.join(" ")}\nworkers=${workers}\nshards=${JSON.stringify({ include: shards })}\n`,
  );
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
