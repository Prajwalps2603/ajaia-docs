import { defineConfig } from "@playwright/test";

// Set BASE_URL to run the same tests against a deployment.
const remote = process.env.BASE_URL;
const port = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: remote ?? `http://localhost:${port}`,
    channel: "chrome", // uses the installed Chrome, so there's no browser to download
    trace: "retain-on-failure",
  },
  webServer: remote
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${port}`,
        url: `http://localhost:${port}/login`,
        env: { LOCAL_DATABASE_URL: "file:data/e2e.db" },
        timeout: 120_000,
      },
});
