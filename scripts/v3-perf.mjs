/**
 * v3 base-table performance — bundler build, first render, sort/page/search
 * updates, and optional panel first-open.
 *
 * Smaller bytes must not buy a slower table, a layout shift, a hydration
 * mismatch or a delayed first interaction. This drives the unstyled landing
 * demo (search, sort, pager, column menu) and the packed adapter-root
 * fixtures, then holds the numbers against `scripts/v3-perf-baseline.json`.
 *
 * A baseline belongs to the machine it was measured on. Where the machine
 * changes from run to run, `--against` names another built checkout and both
 * are measured in alternating rounds on the same machine: the nightly
 * workflow holds `main` to the previous release that way. `--baseline` names
 * another stored file; one that does not exist yet is written by the run that
 * asks for it.
 *
 *   node scripts/v3-perf.mjs
 *   node scripts/v3-perf.mjs --update
 *   node scripts/v3-perf.mjs --port 4321
 *   node scripts/v3-perf.mjs --against ../previous-release
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

import { measure } from "./bundle-budget.mjs";
import { fixtureFolders, FIXTURES } from "./consumer-fixtures.mjs";
import { packedConsumer, workspacePackages } from "./packed-consumers.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : (args[i + 1] ?? true);
};
const BASELINE_PATH = join(
  ROOT,
  String(flag("baseline", "scripts/v3-perf-baseline.json"))
);
const PORT = Number(flag("port", "4321"));
const AGAINST = flag("against", null);
/** The other checkout's showcase runs beside this one's. */
const AGAINST_PORT = PORT + 100;
/**
 * The showcase's web fonts are render-blocking stylesheets on another host, so
 * with the network reachable a first render times that host's answer. Every
 * name but localhost fails to resolve at once, and the figures are the table's.
 */
const LOCAL_ONLY = "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost";
/** Alternating rounds per checkout when two are compared. */
const COMPARED_ROUNDS = 3;
const UPDATE = args.includes("--update");
const JSON_OUT = args.includes("--json");
const TOLERANCE = 0.25;
const ABSOLUTE_MS = 80;

const PARSE_FIXTURES = ["unstyled · table", "mui · table", "antd · table"];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Three build times per fixture, from the packages of the checkout at `root`. */
async function sampleParseBuild(root) {
  const packages = workspacePackages(root);
  const fixtures = PARSE_FIXTURES.map((name) =>
    FIXTURES.find((entry) => entry.name === name)
  );
  const install = packedConsumer(fixtureFolders(fixtures, packages), {
    peers: true,
    packages,
  });
  const samples = {};
  try {
    for (const fixture of fixtures) {
      samples[fixture.name] = [];
      for (let i = 0; i < 3; i++) {
        const { buildMs } = await measure(fixture, install.dir, install);
        samples[fixture.name].push(buildMs);
      }
    }
  } finally {
    install.dispose();
  }
  return samples;
}

async function serving(port) {
  try {
    const res = await fetch(`http://localhost:${port}/tailwind/`, {
      signal: AbortSignal.timeout(1500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function startShowcase(root, port) {
  const showcase = join(root, "apps/showcase");
  const preview = join(showcase, "node_modules/.bin/vite");
  if (!existsSync(preview)) {
    throw new Error(
      `no vite binary in ${showcase} — run \`pnpm install\` there first`
    );
  }
  const built = existsSync(join(showcase, "dist/tailwind/index.html"));
  // A development server and a production build are not comparable.
  if (AGAINST && !built) {
    throw new Error(`no built showcase in ${showcase} — build it first`);
  }
  const child = spawn(
    preview,
    [...(built ? ["preview"] : []), "--port", String(port), "--strictPort"],
    { cwd: showcase, stdio: "ignore" }
  );
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await serving(port)) return child;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  child.kill();
  throw new Error(`showcase did not answer on :${port} within 60s`);
}

/**
 * Wait until a part is on screen, checked on every frame of the page.
 *
 * `locator.waitFor` checks less and less often, down to twice a second, so a
 * time read after it says when the last check ran, not when the part appeared.
 *
 * @returns {Promise<number>} Milliseconds from the start of the navigation to
 *   the frame that shows the part, on the page's own clock.
 */
async function untilShown(page, part, timeout) {
  const shown = await page.waitForFunction(
    (name) => {
      const element = document.querySelector(
        `[data-adapttable-part="${name}"]`
      );
      return element?.checkVisibility({ visibilityProperty: true })
        ? performance.now()
        : false;
    },
    part,
    { polling: "raf", timeout }
  );
  return Math.round(await shown.jsonValue());
}

const untilReady = (page) => untilShown(page, "pager", 30_000);

async function firstRowText(page) {
  return page.locator('[role="row"]').nth(1).innerText();
}

async function waitRowChange(page, before) {
  await page.waitForFunction((prev) => {
    const rows = document.querySelectorAll('[role="row"]');
    const row = rows[1];
    return (row ? row.innerText : "") !== prev;
  }, before);
}

async function openLanding(browser, port, consoleErrors) {
  const page = await browser.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  await page.addInitScript(() => {
    window.__adapttableCls = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        window.__adapttableCls += entry.value;
      }
    });
    observer.observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(`http://localhost:${port}/tailwind/`, {
    waitUntil: "domcontentloaded",
  });
  return { page, firstRenderMs: await untilReady(page) };
}

async function timeSort(page) {
  const header = page
    .locator('[data-adapttable-part="sort-button"]')
    .first()
    .locator("xpath=ancestor::*[@role='columnheader'][1]");
  const before = (await header.getAttribute("aria-sort")) ?? "";
  const started = Date.now();
  await page.locator('[data-adapttable-part="sort-button"]').first().click();
  await page.waitForFunction((prev) => {
    const el = document
      .querySelector('[data-adapttable-part="sort-button"]')
      ?.closest('[role="columnheader"]');
    return (el?.getAttribute("aria-sort") ?? "") !== prev;
  }, before);
  return Date.now() - started;
}

async function timePage(page, part) {
  const before = await firstRowText(page);
  const started = Date.now();
  await page.locator(`[data-adapttable-part="${part}"]`).click();
  await waitRowChange(page, before);
  return Date.now() - started;
}

async function timeSearch(page, query) {
  const field = page.locator('[data-adapttable-part="search"]');
  const before = await firstRowText(page);
  const started = Date.now();
  await field.fill(query);
  await waitRowChange(page, before);
  return Date.now() - started;
}

async function timePanelOpen(page) {
  const started = Date.now();
  await page
    .locator('[data-adapttable-part="column-menu-button"]')
    .first()
    .click();
  await untilShown(page, "column-menu-panel", 10_000);
  return Date.now() - started;
}

async function sampleInteraction(port) {
  const browser = await chromium.launch({ args: [LOCAL_ONLY] });
  const consoleErrors = [];
  const firstRenders = [];
  const panelOpens = [];
  const clsSamples = [];
  let page;

  try {
    for (let i = 0; i < 3; i++) {
      const opened = await openLanding(browser, port, consoleErrors);
      firstRenders.push(opened.firstRenderMs);
      panelOpens.push(await timePanelOpen(opened.page));
      clsSamples.push(
        await opened.page.evaluate(() => window.__adapttableCls ?? 0)
      );
      await opened.page.keyboard.press("Escape");
      if (i < 2) await opened.page.close();
      else page = opened.page;
    }

    const sortSamples = [];
    for (let i = 0; i < 5; i++) sortSamples.push(await timeSort(page));

    const pageSamples = [];
    for (let i = 0; i < 5; i++) {
      pageSamples.push(
        await timePage(page, i % 2 === 0 ? "page-next" : "page-prev")
      );
    }

    const searchSamples = [];
    for (const query of ["Hopper", "Turing", "Founder"]) {
      searchSamples.push(await timeSearch(page, query));
      await page.locator('[data-adapttable-part="search"]').fill("");
      await untilReady(page);
    }

    return {
      firstRenderMs: firstRenders,
      sortMs: sortSamples,
      pageMs: pageSamples,
      searchMs: searchSamples,
      panelFirstOpenMs: panelOpens,
      cls: clsSamples,
      hydrationErrors: consoleErrors.filter((text) => /hydrat/i.test(text)),
    };
  } finally {
    await browser.close();
  }
}

const TIMINGS = [
  "firstRenderMs",
  "sortMs",
  "pageMs",
  "searchMs",
  "panelFirstOpenMs",
];

/** One figure per metric from every round's samples of one checkout. */
function summarize(rounds) {
  const all = (pick) => rounds.flatMap(pick);
  return {
    measuredAt: new Date().toISOString().slice(0, 10),
    method:
      "rolldown build time of packed adapter-root fixtures (bundler, not browser parse); Playwright against /tailwind/ for first render, sort, page, search and column-menu first-open. React and the kit stay external in the build fixtures.",
    parseBuildMs: Object.fromEntries(
      PARSE_FIXTURES.map((name) => [
        name,
        median(all((round) => round.parseBuild[name])),
      ])
    ),
    ...Object.fromEntries(
      TIMINGS.map((name) => [
        name,
        median(all((round) => round.interaction[name])),
      ])
    ),
    cls: Number(Math.max(...all((round) => round.interaction.cls)).toFixed(4)),
    hydrationErrors: all((round) => round.interaction.hydrationErrors),
  };
}

function report(label, figures) {
  const { parseBuildMs } = figures;
  if (label) console.log(label);
  console.log(
    `bundler build  unstyled ${parseBuildMs["unstyled · table"]}ms  mui ${parseBuildMs["mui · table"]}ms  antd ${parseBuildMs["antd · table"]}ms`
  );
  console.log(
    `first render ${figures.firstRenderMs}ms  sort ${figures.sortMs}ms  page ${figures.pageMs}ms  search ${figures.searchMs}ms  panel ${figures.panelFirstOpenMs}ms  CLS ${figures.cls}`
  );
}

/**
 * Measure each checkout once per round, reversing the order every round so
 * neither always runs first.
 */
async function measureCheckouts(checkouts, rounds) {
  const samples = new Map(checkouts.map((checkout) => [checkout, []]));
  for (let round = 0; round < rounds; round++) {
    const order = round % 2 === 0 ? checkouts : [...checkouts].reverse();
    for (const checkout of order) {
      samples.get(checkout).push({
        parseBuild: await sampleParseBuild(checkout.root),
        interaction: await sampleInteraction(checkout.port),
      });
    }
  }
  return checkouts.map((checkout) => summarize(samples.get(checkout)));
}

function loadBaseline() {
  if (!existsSync(BASELINE_PATH)) return null;
  return JSON.parse(readFileSync(BASELINE_PATH, "utf8"));
}

function regressions(current, baseline) {
  const failures = [];
  const compare = (label, value, floor) => {
    if (floor == null) return;
    const allowed = Math.max(floor * (1 + TOLERANCE), floor + ABSOLUTE_MS);
    if (value > allowed) {
      failures.push(
        `${label} ${value}ms > ${floor}ms + ${Math.round(TOLERANCE * 100)}%/${ABSOLUTE_MS}ms`
      );
    }
  };
  compare("firstRender", current.firstRenderMs, baseline.firstRenderMs);
  compare("sort", current.sortMs, baseline.sortMs);
  compare("page", current.pageMs, baseline.pageMs);
  compare("search", current.searchMs, baseline.searchMs);
  compare(
    "panelFirstOpen",
    current.panelFirstOpenMs,
    baseline.panelFirstOpenMs
  );
  for (const name of PARSE_FIXTURES) {
    compare(
      `bundler build ${name}`,
      current.parseBuildMs[name],
      baseline.parseBuildMs?.[name]
    );
  }
  if (current.cls > Math.max(0.01, (baseline.cls ?? 0) + 0.01)) {
    failures.push(`CLS ${current.cls} is a material layout shift`);
  }
  if (current.hydrationErrors.length) {
    failures.push(`hydration errors: ${current.hydrationErrors.join("; ")}`);
  }
  return failures;
}

/** Print the verdict and fail the run on a regression. */
function hold(current, baseline) {
  const failures = regressions(current, baseline);
  if (failures.length) {
    console.error(`\n${failures.join("\n")}`);
    process.exitCode = 1;
  } else if (!JSON_OUT) {
    console.log("\n✓ no material base performance regression");
  }
}

function holdToStoredBaseline(current) {
  if (JSON_OUT) console.log(JSON.stringify(current, null, 2));
  else report(null, current);

  const baseline = loadBaseline();
  if (!UPDATE && baseline) {
    hold(current, baseline);
    return;
  }
  const stored = { ...current };
  delete stored.hydrationErrors;
  writeFileSync(BASELINE_PATH, `${JSON.stringify(stored, null, 2)}\n`);
  if (!JSON_OUT) {
    console.log(
      UPDATE
        ? `\nwrote ${BASELINE_PATH}`
        : `\nlocked first baseline at ${BASELINE_PATH}`
    );
  }
  if (current.hydrationErrors.length) process.exitCode = 1;
}

function holdToCheckout(current, other) {
  if (JSON_OUT) {
    console.log(JSON.stringify({ current, against: other }, null, 2));
  } else {
    report(`against ${AGAINST}`, other);
    report("\nthis checkout", current);
  }
  hold(current, other);
}

const checkouts = [{ root: ROOT, port: PORT }];
if (AGAINST) {
  checkouts.push({ root: resolve(String(AGAINST)), port: AGAINST_PORT });
}

const started = [];
try {
  for (const { root, port } of checkouts) {
    if (await serving(port)) {
      if (!AGAINST) continue;
      throw new Error(
        `:${port} already serves a showcase — stop it, so ${root} is the one measured`
      );
    }
    started.push(await startShowcase(root, port));
    if (!JSON_OUT) console.log(`started the showcase on :${port} for this run`);
  }
  const [current, other] = await measureCheckouts(
    checkouts,
    AGAINST ? COMPARED_ROUNDS : 1
  );
  if (other) holdToCheckout(current, other);
  else holdToStoredBaseline(current);
} finally {
  for (const child of started) child.kill();
}
