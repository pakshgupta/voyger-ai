import { defineConfig, devices } from "@playwright/test";

const PORT = 3123;

/**
 * End-to-end tests against the production build (`next build` first). The
 * API is mocked inside each test, so no backend is needed. Locally this uses
 * the installed Chrome; CI installs Playwright's Chromium.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    ...(process.env.CI ? {} : { channel: "chrome" }),
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/plan`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
