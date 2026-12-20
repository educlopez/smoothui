import { readFileSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const cohort: string[] = JSON.parse(
  readFileSync(
    new URL("./tests/component-browser/cohort.json", import.meta.url),
    "utf8",
  ),
);

const origin = "http://127.0.0.1:4178";
const runCohort = process.env.SMOOTHUI_FIXTURE_COHORT === "1";

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  globalTimeout: runCohort ? 180_000 : 60_000,
  outputDir: ".turbo/browser-fixtures",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  retries: 0,
  testDir: runCohort ? "tests/browser" : "tests/component-browser",
  ...(runCohort ? { testMatch: cohort.map((file) => `**/${file}`) } : {}),
  use: { baseURL: origin, trace: "retain-on-failure" },
  webServer: {
    command: "node scripts/ci/serve-browser-fixtures.mjs",
    reuseExistingServer: false,
    timeout: 30_000,
    url: origin,
  },
  workers: 1,
});
