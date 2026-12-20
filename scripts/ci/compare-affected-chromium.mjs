import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { readPlaywrightCases } from "./run-timed-chromium-shard.mjs";

const byPath = (a, b) => a.localeCompare(b, "en");

export const compareSpecs = (planned, discovered) => {
  const rules = new Set(planned);
  const native = new Set(discovered);
  return {
    both: [...rules].filter((file) => native.has(file)).sort(byPath),
    playwrightOnly: [...native].filter((file) => !rules.has(file)).sort(byPath),
    selectorOnly: [...rules].filter((file) => !native.has(file)).sort(byPath),
  };
};

const main = () => {
  const planned = process.argv.slice(2);
  const affected = readPlaywrightCases(
    "--only-changed=HEAD^1",
    "--pass-with-no-tests",
  );
  const report = compareSpecs(
    planned,
    [...affected.keys()].map((file) => `tests/browser/${file}`),
  );
  const summary = [
    "### Chromium selector observation",
    "Playwright's dependency analysis is diagnostic only; it does not change this run.",
    `- Both: ${report.both.join(", ") || "none"}`,
    `- Rules only: ${report.selectorOnly.join(", ") || "none"}`,
    `- Playwright only: ${report.playwrightOnly.join(", ") || "none"}`,
    "",
  ].join("\n");
  process.stdout.write(summary);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
