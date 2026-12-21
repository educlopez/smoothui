import { globSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const thresholds = { branches: 48, functions: 62, lines: 70, statements: 70 };
const sourceFolders = [
  "blocks",
  "components",
  "hooks",
  "lib",
  "templates",
  "utils",
];
const sourcePatterns = sourceFolders.flatMap((folder) => [
  `${folder}/**/*.ts`,
  `${folder}/**/*.tsx`,
]);

export const prepareCoverage = (workspace, directory) => {
  const sources = [
    ...new Set(
      globSync(sourcePatterns, {
        cwd: workspace,
        exclude: ["**/__tests__/**", "**/*.d.ts", "**/node_modules/**"],
      }).map((file) => realpathSync(resolve(workspace, file))),
    ),
  ];
  if (sources.length === 0) {
    throw new Error("No workspace coverage sources found");
  }
  const { createInstrumenter } = require("istanbul-lib-instrument");
  const instrumenter = createInstrumenter({
    parserPlugins: ["typescript", "jsx"],
  });
  const baseline = {};
  const manifest = {};
  for (const [index, path] of sources.entries()) {
    const filename = `source-${index}.txt`;
    const contents = instrumenter.instrumentSync(
      readFileSync(path, "utf8"),
      path,
    );
    writeFileSync(join(directory, filename), contents);
    manifest[path] = filename;
    baseline[path] = instrumenter.lastFileCoverage();
  }
  writeFileSync(join(directory, "sources.json"), JSON.stringify(manifest));
  // The baseline keeps unimported modules in all four denominators.
  writeFileSync(join(directory, "baseline.json"), JSON.stringify(baseline));
};

export const assertCoverage = (summary) => {
  for (const [metric, minimum] of Object.entries(thresholds)) {
    const result = summary[metric];
    if (
      !(result?.total && Number.isFinite(result.pct) && result.pct >= minimum)
    ) {
      throw new Error(
        `Workspace ${metric} coverage: ${result?.pct ?? "missing"}%; requires ${minimum}%`,
      );
    }
  }
};

export const reportCoverage = (workspace, directory) => {
  const { createCoverageMap } = require("istanbul-lib-coverage");
  const { createContext } = require("istanbul-lib-report");
  const reports = require("istanbul-reports");
  const coverage = createCoverageMap(
    JSON.parse(readFileSync(join(directory, "baseline.json"), "utf8")),
  );
  const receipts = globSync("worker-*.json", { cwd: directory });
  if (receipts.length === 0) {
    throw new Error("Bun recorded no workspace coverage");
  }
  for (const receipt of receipts) {
    coverage.merge(JSON.parse(readFileSync(join(directory, receipt), "utf8")));
  }
  const context = createContext({
    coverageMap: coverage,
    dir: join(workspace, "coverage"),
  });
  for (const name of ["text-summary", "json-summary", "lcovonly"]) {
    reports.create(name).execute(context);
  }
  assertCoverage(coverage.getCoverageSummary().data);
};
