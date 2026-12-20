import { defineConfig, devices } from "@playwright/test";

const origin = "http://127.0.0.1:4178";

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  globalTimeout: 60_000,
  outputDir: ".turbo/browser-fixtures",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  retries: 0,
  testDir: "tests/component-browser",
  use: { baseURL: origin, trace: "retain-on-failure" },
  webServer: {
    command: "node scripts/ci/serve-browser-fixtures.mjs",
    reuseExistingServer: false,
    timeout: 30_000,
    url: origin,
  },
  workers: 1,
});
