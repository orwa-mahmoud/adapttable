/**
 * The Playwright config of the clip recorder. `scripts/record-clips.mjs`
 * runs it; the end-to-end suite has its own, at the repository's root.
 *
 * Playwright's runner is used because it loads the TypeScript helpers the
 * end-to-end tests already have for each kit, and serves the built showcase
 * for as long as the pages are played.
 */
import { defineConfig } from "@playwright/test";

import { REPO_ROOT } from "./paths.mjs";

/** The port this run serves the built showcase on; it must be free. */
const PORT = Number(process.env.CLIPS_PORT ?? 4321);

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.clip.ts",
  // The same paths the end-to-end tests read neutral source through.
  tsconfig: "../../e2e/tsconfig.json",
  fullyParallel: true,
  // A page is recorded once: a second try would hide a step that fails.
  retries: 0,
  workers: Number(process.env.CLIPS_WORKERS ?? 2),
  // A page is played twice and encoded; saving a model's answers waits for
  // the model.
  timeout: 600_000,
  // Two pages are played and encoded at once, so a check may wait its turn.
  expect: { timeout: 15_000 },
  reporter: "list",
  use: { browserName: "chromium" },
  webServer: {
    // The server builds the showcase first unless SHOWCASE_SKIP_BUILD=1.
    command: `node scripts/serve-showcase.mjs --port ${String(PORT)}`,
    cwd: REPO_ROOT,
    url: `http://localhost:${String(PORT)}`,
    // A server that is already on the port may serve another build, so the
    // run stops there; CLIPS_PORT names a free port.
    reuseExistingServer: false,
    timeout: 600_000,
  },
});
