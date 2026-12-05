import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 2,
  timeout: 35000,
  reporter: "list",
  use: {
    baseURL: process.env.TEST_URL || "http://localhost:4321",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node scripts/preview.mjs",
    url: "http://localhost:4321",
    reuseExistingServer: true,
  },
  projects: (["chromium", "firefox", "webkit"] as const).flatMap(
    (browserName) => [
      {
        name: browserName + "-desktop",
        use: { browserName, viewport: { width: 1440, height: 900 } },
      },
      {
        name: browserName + "-touch",
        use: {
          browserName,
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          deviceScaleFactor: 2,
        },
      },
    ],
  ),
});
