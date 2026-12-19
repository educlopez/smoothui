import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  impactRules,
  repeatSpecs,
  unrelatedPaths,
} from "./browser-test-impact.mjs";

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

export const selectSpecs = ({ files, knownSpecs }) => {
  const available = new Set(knownSpecs);
  const selected = new Set();

  for (const file of files) {
    if (available.has(file)) {
      selected.add(file);
      continue;
    }

    if (file === "package.json" || file.endsWith("/package.json")) {
      return fullPlan("Package manifest changed");
    }

    const matchingRules = impactRules.filter(({ paths }) =>
      paths.some((path) => matches(file, path))
    );
    if (matchingRules.length === 0) {
      if (unrelatedPaths.some((path) => matches(file, path))) {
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
    }
  )
    .split("\0")
    .filter(Boolean);

export const planBrowserRuns = ({
  baseRef,
  enforce,
  event,
  forceFull,
  readDiff = changedFiles,
  knownSpecs,
}) => {
  let proposed = fullPlan("Not a pull request to develop");
  if (event === "pull_request" && baseRef === "develop") {
    if (forceFull) {
      proposed = fullPlan("ci:full label");
    } else {
      try {
        proposed = selectSpecs({ files: readDiff(), knownSpecs });
      } catch {
        proposed = fullPlan("Could not read the PR merge diff");
      }
    }
  }

  const actual =
    enforce || proposed.mode === "full"
      ? proposed
      : fullPlan("Observation mode");
  return {
    actual,
    proposed,
    repeat:
      actual.mode === "full"
        ? repeatSpecs
        : repeatSpecs.filter((spec) => actual.specs.includes(spec)),
  };
};

const describe = (plan) =>
  plan.mode === "affected"
    ? plan.specs.map((spec) => `\`${spec}\``).join(", ")
    : plan.mode;

const main = () => {
  const { actual, proposed, repeat } = planBrowserRuns({
    baseRef: process.env.GITHUB_BASE_REF,
    enforce: process.env.BROWSER_TEST_SELECTION === "affected",
    event: process.env.GITHUB_EVENT_NAME,
    forceFull: process.env.CI_FULL === "true",
    knownSpecs: readSpecs(),
  });
  const lines = [
    "### Chromium test selection",
    `- Would run: ${describe(proposed)} (${proposed.reason})`,
    `- Running: ${describe(actual)} (${actual.reason})`,
    `- Repeat: ${repeat.length ? repeat.map((spec) => `\`${spec}\``).join(", ") : "none"}`,
    "",
  ];

  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `mode=${actual.mode}\nspecs=${actual.specs.join(" ")}\nrepeat=${repeat.join(" ")}\n`
  );
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
