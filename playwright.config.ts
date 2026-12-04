import { defineConfig, devices } from "@playwright/test";

/*
 * Kept deliberately small: one browser, no CI wiring, no visual-regression
 * baselines. These tests exist to verify the things that cannot be checked by
 * reading the code — the Content Security Policy the build generates,
 * responsive overflow, and document structure.
 *
 * It builds and serves the real static output rather than running the dev
 * server, so what the tests measure is what would deploy.
 *
 * Artefacts go to test-results/ and playwright-report/, both already
 * git-ignored — reports are review material, not site code.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,

  use: {
    baseURL: "http://localhost:4330",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  /*
   * Its own port, never reused, and its own server.
   *
   * On the default 4321 a dev server left running in another terminal gets
   * silently adopted, and the whole suite then measures dev output — different
   * CSP, unminified assets, and the dev toolbar painted over the page. That
   * happened, and the results were wrong before it was caught.
   *
   * `astro preview` is not used because it daemonises, so Playwright sees its
   * command exit and aborts. tests/support/serve.mjs explains the rest.
   */
  webServer: {
    command: "pnpm build && node tests/support/serve.mjs dist 4330",
    url: "http://localhost:4330",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
