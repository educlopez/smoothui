import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  libraryInventory,
  runBunWorkspaceTests,
  runRiskTests,
} from "./ci/bun-workspace.mjs";

const slug = /^[a-z0-9-]+$/;
const isGuard = (file) =>
  file.startsWith("__tests__/") || file.startsWith("components/__tests__/");

export const planUnitRun = ({ mode, slugs: rawSlugs = "", files }) => {
  const slugs = rawSlugs.split(",").filter(Boolean);
  const canScope =
    ["observe", "affected"].includes(mode) &&
    slugs.length > 0 &&
    slugs.every((value) => slug.test(value));
  if (!canScope) {
    return { full: true, required: [] };
  }
  const required = files.filter(
    (file) =>
      isGuard(file) ||
      slugs.some(
        (value) =>
          file.startsWith(`components/${value}/__tests__/`) ||
          file.startsWith(`templates/${value}/__tests__/`),
      ),
  );
  return {
    full: mode !== "affected" || required.every(isGuard),
    required,
  };
};

/** Another Bun fails every test with errors that never mention the version. */
export const bunVersionProblem = (running, pinned) =>
  running === pinned
    ? null
    : `Bun ${pinned} is required (.bun-version), but ${running ? `${running} is running` : "no bun is on PATH"}. Install it with: npm install -g bun@${pinned}`;

const assertBunVersion = () => {
  const pinned = readFileSync(
    new URL("../.bun-version", import.meta.url),
    "utf8",
  ).trim();
  let running = null;
  try {
    running = execFileSync("bun", ["--version"], { encoding: "utf8" }).trim();
  } catch {
    // Reported below as missing.
  }
  const problem = bunVersionProblem(running, pinned);
  if (problem) {
    throw new Error(problem);
  }
};

const hasBase = () => {
  try {
    execFileSync("git", ["rev-parse", "--verify", "HEAD^1^{commit}"], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
};

const main = () => {
  assertBunVersion();
  const [, , target] = process.argv;
  if (target === "risk" || target === "cli") {
    runRiskTests(target === "cli");
    return;
  }
  const files = libraryInventory();
  const { full, required } = planUnitRun({
    files,
    mode: target === "workspace" ? "full" : process.env.CI_UNIT_MODE,
    slugs: process.env.CI_SLUGS,
  });
  const coverage = full || !hasBase();
  const report = [
    "### Bun workspace tests",
    `- Running: ${coverage ? `full suite with coverage (${files.length} files)` : `required files (${required.length}) and Bun dependency matches`}`,
    ...required.map((path) => `  - \`${path}\``),
    "",
  ].join("\n");
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }
  process.stdout.write(report);
  if (coverage) {
    runBunWorkspaceTests({ files });
    return;
  }
  runBunWorkspaceTests({ coverage: false, files: required });
  const requiredSet = new Set(required);
  const otherFiles = files.filter((file) => !requiredSet.has(file));
  if (otherFiles.length > 0) {
    runBunWorkspaceTests({
      coverage: false,
      files: otherFiles,
      flags: ["--changed=HEAD^1", "--pass-with-no-tests"],
    });
  }
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = error.status || 1;
  }
}
