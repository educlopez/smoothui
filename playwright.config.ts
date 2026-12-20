import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  reporter: process.env.CI
    ? [
        ["github"],
        ["html", { open: "never" }],
        ...(process.env.PLAYWRIGHT_PR_TIMINGS === "1"
          ? [["./scripts/ci/playwright-timings.ts"] as const]
          : []),
      ]
    : "list",
  retries: process.env.CI ? 1 : 0,
  testDir: "tests/browser",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: {
    command: "pnpm --filter docs dev",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Let Turbopack compile the docs route during server startup rather
    // than spending the first mobile test's timeout compiling it.
    url: "http://localhost:3000/docs/components/dock",
  },
  workers: process.env.CI ? 1 : undefined,
});
