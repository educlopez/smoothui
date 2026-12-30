import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const safeFile = /^[\w./-]+\.(?:[cm]?[jt]sx?)$/;
const shardName = /^([1-9])\/([2-9])$/;
const traversal = /(?:^|\/)\.\.(?:\/|$)/;

export const collectCases = ({ suites }) => {
  const files = new Map();
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      if (
        !safeFile.test(spec.file) ||
        spec.file.startsWith("/") ||
        traversal.test(spec.file)
      ) {
        throw new Error(`Unsupported Playwright test path: ${spec.file}`);
      }
      const cases = files.get(spec.file) ?? [];
      for (const item of spec.tests) {
        cases.push(`${spec.id}:${item.projectId}`);
      }
      files.set(spec.file, cases);
    }
    for (const child of suite.suites ?? []) {
      visit(child);
    }
  };
  for (const suite of suites) {
    visit(suite);
  }
  return files;
};

export const balanceFiles = (files, timings, total) => {
  const weights = [...files.keys()]
    .map((file) => timings[file])
    .filter((weight) => Number.isFinite(weight) && weight > 0)
    .sort((a, b) => a - b);
  const fallback = weights[Math.floor(weights.length / 2)] ?? 15_000;
  const shards = Array.from({ length: total }, () => ({
    files: [],
    milliseconds: 0,
  }));
  const weighted = [...files.keys()]
    .map((file) => ({
      file,
      milliseconds:
        Number.isFinite(timings[file]) && timings[file] > 0
          ? timings[file]
          : fallback,
    }))
    .sort(
      (a, b) =>
        b.milliseconds - a.milliseconds || a.file.localeCompare(b.file, "en"),
    );
  for (const { file, milliseconds } of weighted) {
    const target = shards.reduce((lightest, shard) =>
      shard.milliseconds < lightest.milliseconds ? shard : lightest,
    );
    target.files.push(file);
    target.milliseconds += milliseconds;
  }
  return shards;
};

export const verifyShardCases = (allCases, shardFiles, selected) => {
  const expected = shardFiles.flatMap((file) => allCases.get(file)).sort();
  const actual = [...selected.values()].flat().sort();
  if (
    !expected.length ||
    expected.length !== actual.length ||
    expected.some((id, i) => id !== actual[i])
  ) {
    throw new Error(
      `Playwright test-list mismatch: expected ${expected.length} cases, found ${actual.length}`,
    );
  }
  return expected.length;
};

const playwright = ["exec", "playwright", "test"];

const inventory = (...args) =>
  collectCases(
    JSON.parse(
      execFileSync(
        "pnpm",
        [...playwright, "--list", "--reporter=json", ...args],
        {
          encoding: "utf8",
          maxBuffer: 8 * 1024 * 1024,
          timeout: 60_000,
        },
      ),
    ),
  );

const main = () => {
  const [, , shard, verifyOnly] = process.argv;
  const [index, total] = (shardName.exec(shard) ?? []).slice(1).map(Number);
  if (!(index <= total)) {
    throw new Error("Expected a Chromium shard such as 1/4");
  }
  const timings = JSON.parse(
    readFileSync(
      new URL("./chromium-timing-baseline.json", import.meta.url),
      "utf8",
    ),
  );
  const allCases = inventory();
  const shards = balanceFiles(allCases, timings.specMilliseconds, total);
  const current = shards[index - 1];
  const directory = mkdtempSync(join(tmpdir(), "smoothui-chromium-shard-"));
  try {
    const list = join(directory, "tests.txt");
    writeFileSync(list, `${current.files.join("\n")}\n`);
    const selection = ["--test-list", list];
    const count = verifyShardCases(
      allCases,
      current.files,
      inventory(...selection),
    );
    const caseCount = [...allCases.values()].reduce(
      (sum, items) => sum + items.length,
      0,
    );
    process.stdout.write(
      `Chromium timed shard ${shard}: ${count}/${caseCount} cases in ${current.files.length}/${allCases.size} specs; estimated ${Math.round(current.milliseconds / 1000)} s.\n`,
    );
    if (verifyOnly !== "--verify-only") {
      execFileSync("pnpm", [...playwright, "--workers=1", ...selection], {
        stdio: "inherit",
      });
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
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
