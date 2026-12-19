import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { relative, resolve } from "node:path";

const workspace = resolve("packages/smoothui");
const vitest = ["--filter", "smoothui", "exec", "vitest"];
const testPath = /^(?:[\w-]+\/)*[\w.-]+\.test\.tsx?$/;
const slug = /^[a-z0-9-]+$/;

const discover = (flags) => {
  const output = execFileSync(
    "pnpm",
    [...vitest, "list", "--filesOnly", "--json", ...flags],
    {
      encoding: "utf8",
      timeout: 60_000,
    }
  );
  const result = JSON.parse(output);
  if (!Array.isArray(result)) {
    throw new Error("Unrecognized Vitest inventory");
  }
  return result.map(({ file }) => {
    const path = relative(workspace, file);
    if (!testPath.test(path)) {
      throw new Error("Unrecognized Vitest path");
    }
    return path;
  });
};

const plan = () => {
  const mode = process.env.CI_UNIT_MODE;
  const slugs = (process.env.CI_SLUGS ?? "").split(",").filter(Boolean);
  if (
    !(mode === "affected" || mode === "observe") ||
    slugs.length === 0 ||
    !slugs.every((value) => slug.test(value))
  ) {
    return { full: true, reason: "Full workspace requested", selection: [] };
  }

  try {
    const inventory = discover([]);
    const related = discover(["--changed", "HEAD^1"]);
    const selection = inventory.filter(
      (path) =>
        related.includes(path) ||
        path.startsWith("__tests__/") ||
        path.startsWith("components/__tests__/") ||
        slugs.some((value) => path.startsWith(`components/${value}/__tests__/`))
    );
    if (
      !selection.some(
        (path) =>
          !(
            path.startsWith("__tests__/") ||
            path.startsWith("components/__tests__/")
          )
      )
    ) {
      return { full: true, reason: "No non-guard Vitest match", selection };
    }
    return {
      full: mode === "observe",
      reason:
        mode === "observe"
          ? "Observation mode"
          : "Related Vitest cases and guards",
      selection,
    };
  } catch {
    return {
      full: true,
      reason: "Could not verify the related Vitest inventory",
      selection: [],
    };
  }
};

const { full, reason, selection } = plan();
const report = [
  "### Vitest workspace selection",
  `- Running: ${full ? "full coverage suite" : `${selection.length} test files`} (${reason})`,
  `- Selected or proposed files: ${selection.length}`,
  ...selection.map((path) => `  - \`${path}\``),
  "",
].join("\n");

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
}
process.stdout.write(`${report}\n`);

const args = full
  ? ["exec", "turbo", "test"]
  : [...vitest, "run", "--coverage=false", ...selection];
try {
  execFileSync("pnpm", args, { stdio: "inherit" });
} catch (error) {
  process.exitCode = error.status || 1;
}
