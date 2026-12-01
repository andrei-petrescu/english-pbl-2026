import { defineConfig } from "@playwright/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const port = 4173;

// On macOS 27 the app-data directory under ~/Library/Application Support is
// TCC-protected for processes started by direct exec (which is how the test
// driver launches browsers), so the bundled Firefox dies with "Could not
// find profile folder". Pointing CoreFoundation at a fresh home sidesteps it;
// the variable is ignored on other platforms.
const firefoxHome =
  process.platform === "darwin" ? mkdtempSync(join(tmpdir(), "pw-ff-home-")) : undefined;

export default defineConfig({
  // Picks up both the static .test.mjs files (they never open a browser) and
  // the browser specs in tests/e2e/. Anything else, like tests/e2e/server.mjs,
  // does not match the default spec/test name pattern.
  testDir: "tests",
  timeout: 10_000,
  // Keep concurrency low: each worker × project pair launches browser
  // processes, and the suite must survive small machines and CI alike.
  workers: 2,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1280, height: 800 },
    trace: "on-first-retry",
  },
  webServer: {
    command: "node tests/e2e/server.mjs",
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        ...(firefoxHome
          ? { launchOptions: { env: { CFFIXED_USER_HOME: firefoxHome } } }
          : {}),
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
