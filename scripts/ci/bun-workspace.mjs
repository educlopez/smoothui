import { execFileSync } from "node:child_process";
import {
  globSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareCoverage, reportCoverage } from "./bun-coverage.mjs";

export const root = realpathSync(
  fileURLToPath(new URL("../../", import.meta.url)),
);
export const workspace = join(root, "packages/smoothui");
const packages = join(root, "packages");
const docs = join(root, "apps/docs");
const workspaceAliases = {
  "@/components/*": "shadcn-ui/components/*",
  "@/lib/*": "shadcn-ui/lib/*",
  "@repo/*": "*",
  "@repo/smoothui": "smoothui",
  "@repo/smoothui-utils": "smoothui-utils",
  "@repo/smoothui-utils/*": "smoothui-utils/*",
  "@repo/smoothui/*": "smoothui/*",
  "@smoothui/data": "data/index.ts",
  "@smoothui/data/*": "data/*",
};
const riskAliases = {
  "@docs/*": join(docs, "*"),
  "@smoothui/data": join(packages, "data/index.ts"),
  "@smoothui/data/*": join(packages, "data/*"),
  react: join(docs, "node_modules/react"),
  "react-dom": join(docs, "node_modules/react-dom"),
  "react-dom/*": join(docs, "node_modules/react-dom/*"),
  "react/*": join(docs, "node_modules/react/*"),
};
const libraryFolders = [
  "blocks",
  "components",
  "hooks",
  "lib",
  "templates",
  "utils",
];
const libraryPatterns = [
  "__tests__/**/*.test.{ts,tsx}",
  ...libraryFolders.map(
    (folder) => `${folder}/**/__tests__/**/*.test.{ts,tsx}`,
  ),
];
const cliPattern = "packages/cli/**/*.test.ts";
const riskPatterns = [
  "scripts/**/*.test.ts",
  cliPattern,
  "apps/docs/app/api/v1/**/*.test.ts",
  "apps/docs/lib/__tests__/**/*.test.ts",
];
const inventory = (cwd, patterns) =>
  globSync(patterns, { cwd, exclude: ["**/node_modules/**"] }).sort();

export const libraryInventory = () => inventory(workspace, libraryPatterns);

const run = ({ aliases, cwd, files, flags = [], coverage = false }) => {
  if (files.length === 0) {
    throw new Error("No tests found in the selected inventory");
  }
  const directory = mkdtempSync(join(tmpdir(), "smoothui-bun-"));
  const config = join(directory, "tsconfig.json");
  const fileList = join(directory, "files.txt");
  try {
    writeFileSync(
      config,
      JSON.stringify({
        compilerOptions: {
          jsx: "react-jsx",
          paths: Object.fromEntries(
            Object.entries(aliases).map(([name, path]) => [name, [path]]),
          ),
        },
      }),
    );
    writeFileSync(fileList, files.map((path) => resolve(cwd, path)).join("\n"));
    if (coverage) {
      prepareCoverage(workspace, directory);
    }
    execFileSync(
      "bun",
      [
        "test",
        `--tsconfig-override=${config}`,
        "--parallel=2",
        "--globals=vitest", // Bun implements this API without installing Vitest.
        ...flags,
        ...(coverage
          ? ["--preload", join(root, "scripts/ci/bun-coverage-preload.mjs")]
          : []),
        `--files-from=${fileList}`,
      ],
      {
        cwd,
        env: coverage
          ? { ...process.env, SMOOTHUI_COVERAGE_DIRECTORY: directory }
          : process.env,
        stdio: "inherit",
      },
    );
    if (coverage) {
      reportCoverage(workspace, directory);
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
};

export const runBunWorkspaceTests = ({
  files = libraryInventory(),
  coverage = true,
  flags = [],
} = {}) =>
  run({
    aliases: Object.fromEntries(
      Object.entries(workspaceAliases).map(([alias, target]) => [
        alias,
        join(packages, target),
      ]),
    ),
    coverage,
    cwd: workspace,
    files,
    flags: [
      "--environment=jsdom",
      "--preload",
      "./test-utils/setup.ts",
      ...flags,
    ],
  });

export const runRiskTests = (cliOnly) =>
  run({
    aliases: riskAliases,
    cwd: root,
    files: inventory(root, cliOnly ? [cliPattern] : riskPatterns),
    flags: [
      "--environment=node",
      "--preload",
      join(root, "scripts/ci/bun-risk-preload.mjs"),
    ],
  });
