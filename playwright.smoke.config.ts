import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.SMOKE_URL;
if (!baseURL) {
  throw new Error("Set SMOKE_URL to the deployed site origin, e.g. https://your-app.vercel.app");
}

export default defineConfig({
  testDir: "e2e-smoke",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
  },
  // No webServer — this suite hits a live deployment only.
});
