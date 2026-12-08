import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 180000,
  expect: { timeout: 20000 },
  workers: 1,
  reporter: "list",
  use: {
    actionTimeout: 15000,
    baseURL: process.env.IRIS_URL || "http://127.0.0.1:3184",
    channel: "chromium",
    viewport: { width: 1366, height: 768 },
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: process.env.IRIS_URL
    ? undefined
    : {
        command: "npm run dev -- --hostname 127.0.0.1 --port 3184",
        url: "http://127.0.0.1:3184",
        reuseExistingServer: true,
        timeout: 120000,
      },
});
