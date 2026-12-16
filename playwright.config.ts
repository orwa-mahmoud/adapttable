import { availableParallelism } from "node:os";

import { defineConfig, devices } from "@playwright/test";

/**
 * E2E smoke suite over the real showcase (`apps/showcase`), which mounts every
 * genuine adapter. jsdom unit tests can't see the bug class this guards —
 * overlay z-index / popover bleed-through, drawer backdrops, sticky headers,
 * pinned-column offsets and virtualization DOM bounds — so these run in a real
 * browser. Depth stays in the unit suites; this is a smoke net.
 *
 * Tiers:
 * - Per-PR / `pnpm test:e2e`: Chromium, the Vite-only `chromium-dev` file,
 *   and the packed Angular consumer. Pull requests also compare the Chromium
 *   visual baselines (`pnpm test:e2e:visual`), in their own job.
 * - Nightly / pre-release (`.github/workflows/e2e-nightly.yml`): Firefox,
 *   WebKit and Pixel 5. Those projects are always defined here so a local
 *   `playwright test --project=firefox` works; the default npm script and the
 *   PR shards pass `--project=chromium` so the extra browsers never run on
 *   every PR.
 */
const PORT = 4321;
/** The dev server the `chromium-dev` project needs, on its own port. */
const DEV_PORT = 4322;
/** Built Astro docs have their own origin; a showcase route is not a guide. */
const DOCS_PORT = 4323;

/** Smoke the extra browsers run. Not the full Chromium suite. */
const CROSS_BROWSER_SPECS = [
  "**/nightly-smoke.spec.ts",
  "**/framework-ui-polish.spec.ts",
  // The assistant leans on color-mix, oklch, clip-path tails and logical
  // insets, and it is the newest surface here — the one most likely to reach
  // for something only one engine ships.
  "**/ai-playground.spec.ts",
  "**/axe-audit.spec.ts",
  "**/aria-parity.spec.ts",
  "**/accessibility-page.spec.ts",
  "**/rtl.spec.ts",
  "**/docs/framework-switch.spec.ts",
];

const MOBILE_SPECS = [
  "**/nightly-smoke.spec.ts",
  "**/framework-ui-polish.spec.ts",
  "**/mobile-page.spec.ts",
  "**/axe-audit.spec.ts",
  "**/docs/framework-switch.spec.ts",
];

export default defineConfig({
  testDir: "./e2e",
  // Browser runners restore showcase and docs artifacts, not package builds.
  // Test imports read neutral source through one explicit project.
  tsconfig: "./e2e/tsconfig.json",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Nine 4-core GitHub-hosted runners, each running two Chromiums beside the
  // production showcase and docs servers, which leaves headroom for those
  // servers. Locally Playwright's own default is half the cores, which leaves
  // most of a laptop idle, so everything but the efficiency cores runs them.
  workers: process.env.CI ? 2 : Math.max(4, availableParallelism() - 2),
  // CI also writes playwright-report/, which the workflows upload on failure,
  // and playwright-timings/, which the next run's shards are balanced by.
  reporter: process.env.CI
    ? [
        ["line"],
        ["html", { open: "never" }],
        ["json", { outputFile: "playwright-timings/report.json" }],
      ]
    : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      // Dev-only, visual baselines, and the extra-browser smoke stay off the
      // per-PR project. `pnpm test:e2e` also passes `--project=chromium`.
      testIgnore: [
        "**/dev-server/**",
        "**/visual/**",
        "**/nightly-smoke.spec.ts",
        // The packed Angular consumer builds and serves itself. The
        // `angular-consumer` project runs it after its packages are built,
        // so a showcase shard does not pack it and does not fail on it.
        "**/angular-packed-consumer.spec.ts",
      ],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Builds and serves its own packed page, so it needs none of the
      // showcase, dev or docs servers the other projects share.
      name: "angular-consumer",
      testMatch: "**/angular-packed-consumer.spec.ts",
      use: { ...devices["Desktop Chrome"] },
      webServer: [],
    },
    {
      // Behaviour that exists only while Vite is serving — today, the real
      // EventSource behind the realtime feed. Kept to one file so the suite
      // itself never waits on a cold route compile again.
      name: "chromium-dev",
      testDir: "./e2e/dev-server",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: `http://localhost:${DEV_PORT}`,
      },
    },
    {
      name: "firefox",
      testMatch: CROSS_BROWSER_SPECS,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testMatch: CROSS_BROWSER_SPECS,
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "mobile-chrome",
      testMatch: MOBILE_SPECS,
      use: { ...devices["Pixel 5"] },
    },
    {
      // Chromium-only visual baselines. OS is part of the path because font
      // rasterisation differs; CI is Linux. See e2e/visual/README.md.
      name: "chromium-visual",
      testMatch: "**/visual/**/*.spec.ts",
      snapshotPathTemplate: "e2e/visual/baselines/{platform}/{arg}{ext}",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
  webServer: [
    {
      // A production build served from disk. The showcase resolves
      // `@adapttable/*` to package SOURCE and `vite build` follows those
      // aliases, so the suite still exercises the current library — with every
      // route already compiled, which is what a dev server could not promise
      // under parallel load.
      command: `node scripts/serve-showcase.mjs --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      // The build runs inside this command; a cold one has to fit here.
      timeout: 600_000,
    },
    {
      command: `pnpm --filter @adapttable/showcase exec vite --port ${DEV_PORT} --strictPort`,
      url: `http://localhost:${DEV_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `node scripts/serve-showcase.mjs --docs --port ${DOCS_PORT}`,
      // Astro has no docs index at /; wait on an actual Angular guide.
      url: `http://localhost:${DOCS_PORT}/angular/getting-started/`,
      reuseExistingServer: !process.env.CI,
      timeout: 600_000,
    },
  ],
});
