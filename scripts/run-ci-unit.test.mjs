import assert from "node:assert/strict";
import { test } from "node:test";
import { assertCoverage } from "./ci/bun-coverage.mjs";
import { bunVersionProblem, planUnitRun } from "./run-ci-unit.mjs";

const rootGuard = "__tests__/catalogue.test.ts";
const componentGuard = "components/__tests__/exports.test.ts";
const colocated = "templates/dashboard/__tests__/dashboard.test.tsx";
const unrelated = "components/banner/__tests__/banner.test.tsx";
const files = [rootGuard, componentGuard, colocated, unrelated];

test("a different or missing Bun is named along with the one to install", () => {
  assert.equal(bunVersionProblem("1.5.0", "1.5.0"), null);
  assert.equal(
    bunVersionProblem("1.3.11", "1.5.0"),
    "Bun 1.5.0 is required (.bun-version), but 1.3.11 is running. Install it with: npm install -g bun@1.5.0",
  );
  assert.ok(bunVersionProblem(null, "1.5.0").includes("no bun is on PATH"));
});

test("affected mode runs package guards and colocated tests explicitly", () => {
  const affected = planUnitRun({ files, mode: "affected", slugs: "dashboard" });
  assert.equal(affected.full, false);
  assert.deepEqual(affected.required, [rootGuard, componentGuard, colocated]);
});

test("observation and unsafe or guards-only selections keep full coverage", () => {
  for (const options of [
    { mode: "observe" },
    { mode: "full" },
    { slugs: "" },
    { slugs: "../dashboard" },
    { slugs: "unmapped" },
  ]) {
    assert.equal(
      planUnitRun({ files, mode: "affected", slugs: "dashboard", ...options })
        .full,
      true,
    );
  }
});

test("the coverage gate independently rejects all four metrics", () => {
  const measured = {
    branches: { pct: 48, total: 100 },
    functions: { pct: 62, total: 100 },
    lines: { pct: 70, total: 100 },
    statements: { pct: 70, total: 100 },
  };
  assert.doesNotThrow(() => assertCoverage(measured));
  for (const name of Object.keys(measured)) {
    const invalid = {
      ...measured,
      [name]: { ...measured[name], pct: measured[name].pct - 1 },
    };
    assert.throws(() => assertCoverage(invalid), new RegExp(name));
    assert.throws(
      () => assertCoverage({ ...measured, [name]: undefined }),
      new RegExp(name),
    );
  }
});
