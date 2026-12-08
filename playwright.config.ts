import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const host = "127.0.0.1";
const baseURL = `http://${host}:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Production build on an in-memory database with one seeded organizer.
    command: `node tests/e2e/support/server.mjs ${host} ${port}`,
    url: baseURL,
  },
});
