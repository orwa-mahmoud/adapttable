/**
 * The performance benchmark suite — the numbers behind every perf claim in the
 * docs, and the regression net under them.
 *
 * It drives the showcase scale demo through a set of scenarios and reports, for
 * each: how many rows and cells actually reach the DOM, the JS heap after the
 * table settles, and how long the table takes to become interactive. The demo
 * is the fixture on purpose — the benchmark measures the real adapter over the
 * real engine, never a synthetic harness that could drift from what ships.
 *
 *   node scripts/bench.mjs                        # all scenarios
 *   node scripts/bench.mjs --smoke                # the CI subset
 *   node scripts/bench.mjs --only patch --port 4321
 *   node scripts/bench.mjs --port 4321 --json     # machine-readable
 *   node scripts/bench.mjs --record               # + probes, saved to bench-runs/
 *   node scripts/bench.mjs --pilot                # composed-engine controller cases
 *   node scripts/bench.mjs --table-runtime --only 250x10 --port 4321
 *   node scripts/bench.mjs --table-runtime --against http://localhost:4322 --port 4321
 *   node scripts/bench.mjs --table-runtime --against ../baseline/showcase-dist
 *   node scripts/bench.mjs --table-runtime --out run.json --log run.log --port 4321
 *   node scripts/bench.mjs --table-runtime --kit vuetify --matrix
 *   node scripts/bench.mjs --table-runtime --dist ../baseline/showcase-dist
 *   node scripts/bench.mjs --table-runtime --kit unstyled --matrix --profile slower
 *
 * When nothing is already on the port it builds the showcase and serves the
 * production build, the code users download, over HTTP/2, and stops that
 * server when it finishes. A page of many small files queues over HTTP/1.1,
 * six requests at a time, and the wait lands in every startup time; HTTP/2 is
 * also what the published site is served over. An already-running server is
 * used as-is and left alone, and `--dist <folder>` serves a showcase that is
 * already built instead of building one — the dev server is the faster loop while
 * iterating, but React's development build runs slower and holds more memory,
 * so `--record` refuses to measure one: a published number comes from a
 * production build only.
 *
 * `--table-runtime` times one scale page: `--kit <key>` names the kit as the
 * showcase matrix does, `--page` a path. `--matrix` runs the baseline cases
 * for that kit: every binding's Unstyled kit runs 100 × 10 paged, 1,000 × 10
 * direct and windowed and 10,000 × 12 windowed, every other kit 100 × 10
 * paged and 1,000 × 10 windowed, each on desktop and phone. `--profile
 * native` or `--profile slower` keeps one CPU profile. `--against` takes the
 * origin of a served build or the folder of a built showcase, which the bench
 * then serves itself; both arms alternate in one run.
 *
 * Playwright is already a dev dependency here (the e2e suite uses it), so
 * this needs no extra install — only its browser, once:
 *
 *   npx playwright install chromium
 *
 * `--record` also runs the probes — the published numbers that are not a
 * scenario: the embedded font in the Arabic PDF export and the size of the
 * mobile card move controls in every kit — and writes the whole run, with the
 * machine and browser it ran on, to `scripts/bench-runs/<date>.json` — or
 * `<date>-2.json`, `-3`… when that day already has a record, because a page
 * that cites a record must keep reading the numbers it published. Every
 * number a docs page publishes points at one of those files.
 *
 * Reading the output: DOM rows is the number that must stay flat as rows grow
 * — that is windowing working. Heap is indicative, not a contract: it moves
 * with the browser build and the machine, so compare arms within one run
 * rather than across days.
 */
import { spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { cpus, platform, release } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, errors } from "@playwright/test";

import {
  adapterByKey,
  builtAdapters,
  pageDirOf,
  SHOWCASE_ADAPTERS,
} from "../apps/showcase/matrix.mjs";
import { serveSiteOverHttp2 } from "./http2-site-server.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : (args[i + 1] ?? true);
};
const PORT = flag("port", "5173");
const SMOKE = args.includes("--smoke");
const JSON_OUT = args.includes("--json");
const RECORD = args.includes("--record");
const TABLE_RUNTIME = args.includes("--table-runtime");
const onlyFlag = flag("only", "");
const ONLY = typeof onlyFlag === "string" ? onlyFlag.toLowerCase() : "";
const outFlag = flag("out", undefined);
const logFlag = flag("log", undefined);
if (outFlag === true) throw new Error("--out needs a file path");
if (logFlag === true) throw new Error("--log needs a file path");
const OUT_FILE = typeof outFlag === "string" ? outFlag : undefined;
const LOG_FILE = typeof logFlag === "string" ? logFlag : undefined;

/** Truncate the showcase build and preview log, and return its descriptor. */
function showcaseLogFd() {
  if (!LOG_FILE) return null;
  mkdirSync(dirname(LOG_FILE), { recursive: true });
  return openSync(LOG_FILE, "w");
}

if (args.includes("--pilot")) {
  const out = join(ROOT, "scripts/bench-runs/2026-11-05-pilot.json");
  const child = spawnSync(
    join(ROOT, "node_modules/.bin/vitest"),
    ["run", "src/engine/pilotBench.test.ts"],
    {
      cwd: join(ROOT, "packages/shared/core"),
      stdio: "inherit",
      env: {
        ...process.env,
        PILOT_OUT: out,
        NODE_OPTIONS: [process.env.NODE_OPTIONS, "--expose-gc"]
          .filter(Boolean)
          .join(" "),
      },
    }
  );
  process.exit(child.status ?? 1);
}

/**
 * Every scenario is a URL against the scale demo plus the shape we expect.
 * `smoke` marks the fast subset CI runs on every pull request; the rest are
 * the full sweep worth running before a release or when perf work lands.
 *
 * A scenario for a feature the library does not have is absent rather than
 * stubbed — a benchmark that measures nothing is worse than a missing one, so
 * each arrives with the feature it measures.
 */
const SCENARIOS = [
  {
    name: "baseline · 50k rows, windowed",
    query: "rows=50000",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  // The flat-count sweep: the same fully loaded, windowed table at four
  // dataset sizes. The DOM row count is the figure that must not move.
  {
    name: "flat count · 1k rows, windowed",
    query: "rows=1000&all=1&virtualize=1",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    name: "flat count · 50k rows, windowed",
    query: "rows=50000&all=1&virtualize=1",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    name: "flat count · 100k rows, windowed",
    query: "rows=100000&all=1&virtualize=1",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    name: "variable height · 20k rows, windowed",
    query: "rows=20000&rowHeight=1",
    smoke: true,
    expect: { maxDomRows: 80 },
  },
  {
    name: "100k rows, windowed",
    query: "rows=100000",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  {
    name: "10k rows, windowed (A/B arm)",
    query: "rows=10000&all=1&virtualize=1",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  {
    name: "10k rows, NOT windowed (A/B arm)",
    query: "rows=10000&all=1&virtualize=0",
    smoke: false,
    expect: { minDomRows: 9000 },
  },
  {
    name: "wide · 100 columns",
    query: "rows=5000&cols=100",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  {
    name: "wide · 500 columns",
    query: "rows=5000&cols=500",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  // The horizontal A/B pair: same table, same rows, columns windowed or not.
  // The cell count is the number that moves, and it is the whole point of
  // windowing an axis nobody scrolls to the end of.
  {
    name: "wide · 500 columns, windowed (A/B arm)",
    query: "rows=5000&cols=500&virtualizeColumns=1",
    smoke: false,
    expect: { maxDomRows: 60, maxCells: 3000 },
  },
  {
    // A 50,000-row hierarchy with every parent open: the flattening walk runs
    // over the whole set, and the window is what keeps the DOM small.
    name: "tree · 50k rows, every parent open",
    query: "rows=50000&tree=1",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  {
    name: "grouped by status",
    query: "rows=20000&scale.groupBy=status",
    smoke: true,
    expect: { maxDomRows: 400 },
  },
  {
    name: "pinned first column",
    query: "rows=20000&scale.colPin=name%3Astart",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    name: "sorted · 100k rows",
    query: "rows=100000&scale.sortBy=budget&scale.sortDir=desc",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    // The server tier over a set no browser can hold: rows are answered a page
    // at a time, so what this measures is the table's cost at a 1,000,000-row
    // total rather than the cost of building 1,000,000 objects.
    name: "server tier · 1M rows",
    query: "tier=server&rows=1000000",
    smoke: true,
    expect: { maxDomRows: 60 },
  },
  {
    name: "editing · 20k rows",
    query: "rows=20000&edit=1",
    smoke: false,
    expect: { maxDomRows: 60 },
  },
  {
    // Realtime patches through the patch API, the way a socket feed would
    // arrive — on the plain pipeline, which rebuilds the view per patch.
    // `awaitPatches` holds the sample open until the burst lands, and the page
    // reports the burst's own elapsed time so a patch-speed regression shows
    // up as a number rather than hiding inside the mount.
    name: "realtime patches · 20k rows, 200 updates",
    query: "rows=20000&patch=200",
    smoke: false,
    awaitPatches: 200,
    expect: { maxDomRows: 60 },
  },
  {
    // The same burst with the incremental engine engaged, so the pair below
    // prints a measured comparison instead of a claim.
    name: "realtime patches · incremental engine",
    query: "rows=20000&patch=200&incremental=1",
    smoke: false,
    awaitPatches: 200,
    expect: { maxDomRows: 60 },
  },
];

/** Mount one scenario and measure it once the rendered row count settles. */
async function sample(query, awaitPatches = 0) {
  const browser = await chromium.launch();
  const page = await browser
    .newContext({
      viewport: { width: 1280, height: 900 },
      ignoreHTTPSErrors: true,
    })
    .then((c) => c.newPage());
  const started = Date.now();
  // `/scale/` is a meta-refresh to `/mantine/scale/` that drops the query
  // string, so `?patch=200` never reached the demo and the A/B was a no-op.
  await page.goto(`${ORIGIN}/mantine/scale/?${query}`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("table tbody tr", {
    state: "attached",
    timeout: 90000,
  });
  const interactiveMs = Date.now() - started;

  // A patch scenario is not finished when the first row paints: hold until the
  // burst the demo was asked for has actually been applied, so the sample
  // covers every re-render it caused rather than the mount alone.
  if (awaitPatches > 0) {
    await page.waitForFunction(
      (n) =>
        Number(
          document
            .querySelector("[data-bench-patches]")
            ?.getAttribute("data-bench-patches")
        ) >= n,
      awaitPatches,
      { timeout: 180_000 }
    );
  }

  // Settle: the virtualizer measures rows after paint, so the count moves for
  // a few frames. Four identical reads in a row is the table holding still.
  let prev = -1;
  let stable = 0;
  while (stable < 4) {
    await page.waitForTimeout(200);
    const c = await page.locator("table tbody tr").count();
    if (c === prev) stable++;
    else {
      stable = 0;
      prev = c;
    }
  }

  const domCells = await page.evaluate(
    () => document.querySelectorAll("table tbody td").length
  );
  // The burst's own elapsed time, stamped by the page between the first patch
  // dispatch and the commit that put the last one on screen. `interactiveMs`
  // is the mount and says nothing about patch speed.
  const patchBurstMs = await page.evaluate(() => {
    const value = document
      .querySelector("[data-bench-burst-ms]")
      ?.getAttribute("data-bench-burst-ms");
    return value == null ? null : Number(value);
  });
  const heapMB = await retainedHeapMB(page);
  await page.context().browser().close();
  return { domRows: prev, domCells, heapMB, interactiveMs, patchBurstMs };
}

/**
 * Retained heap, which is not what `usedJSHeapSize` reports on its own.
 *
 * That figure counts everything allocated and not yet collected, so it answers
 * "how much has V8 got its hands on right now", not "how much does this table
 * hold". The gap is enormous and it is not noise: on a busy machine the
 * virtualized arm reads ~215 MB, and on an idle one the same page reads 17 MB.
 * Under CPU contention V8 cannot finish collecting, even when asked directly.
 *
 * So collect until the number stops falling. Garbage can only ever inflate the
 * reading — it can never push it below what is genuinely retained — which
 * makes the floor the honest answer and makes the measurement reproducible on
 * a laptop that is also doing something else.
 */
async function retainedHeapMB(page, { maxPasses = 10 } = {}) {
  if (!(await page.evaluate(() => "memory" in performance))) return null;
  const cdp = await page.context().newCDPSession(page);
  let min = Infinity;
  let steady = 0;
  for (let pass = 0; pass < maxPasses && steady < 3; pass++) {
    await cdp.send("HeapProfiler.collectGarbage");
    await page.waitForTimeout(120);
    const mb = await page.evaluate(
      () => performance.memory.usedJSHeapSize / 1048576
    );
    if (mb < min - 0.5) {
      min = mb;
      steady = 0;
    } else {
      steady++;
    }
  }
  return Math.round(min);
}

/** A scenario fails only against its own stated expectation, never a diff. */
function verdict(result, expect = {}) {
  const failures = [];
  if (expect.maxDomRows !== undefined && result.domRows > expect.maxDomRows) {
    failures.push(`${result.domRows} DOM rows > ${expect.maxDomRows}`);
  }
  if (expect.minDomRows !== undefined && result.domRows < expect.minDomRows) {
    failures.push(`${result.domRows} DOM rows < ${expect.minDomRows}`);
  }
  // Cells are the number a wide table lives or dies by: windowing the rows of
  // a 500-column table still leaves eleven thousand of them.
  if (expect.maxCells !== undefined && result.domCells > expect.maxCells) {
    failures.push(`${result.domCells} cells > ${expect.maxCells}`);
  }
  return failures;
}

/** Where a server someone else started on the port is reached. */
const RUNNING_ORIGIN = `http://localhost:${PORT}`;

/** The marker a Vite dev server puts in every page it serves. */
const DEV_CLIENT = "/@vite/client";

/**
 * The demo has to be served for any of this to mean anything.
 *
 * When the port is silent this builds the showcase, serves the build, and
 * shuts the server down again at the end. A server already on the port is
 * used as it is.
 */
async function serving() {
  try {
    const res = await fetch(`${RUNNING_ORIGIN}/`, {
      signal: AbortSignal.timeout(1500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** The showcase's vite binary. */
function viteBinary() {
  // The showcase's own vite binary, by absolute path — nothing resolves
  // through PATH, so what runs is the version this repo installed.
  const vite = join(ROOT, "apps/showcase/node_modules/.bin/vite");
  if (!existsSync(vite)) {
    throw new Error(
      `no vite binary at ${vite} — run \`pnpm install\` first, or start the ` +
        `showcase by hand and re-run`
    );
  }
  return vite;
}

/** Build the showcase for production, as the published site is built. */
function showcaseStdio(logFd) {
  if (logFd !== null) return ["ignore", logFd, logFd];
  if (JSON_OUT) return "ignore";
  return "inherit";
}

function buildShowcase(vite, logFd) {
  const build = spawnSync(vite, ["build"], {
    cwd: join(ROOT, "apps/showcase"),
    stdio: showcaseStdio(logFd),
  });
  if (build.status !== 0) {
    throw new Error(
      logFd !== null
        ? `the showcase production build failed — see ${LOG_FILE}`
        : "the showcase production build failed — see the output above"
    );
  }
}

/** The built showcase, as `vite build` leaves it. */
const SHOWCASE_DIST = join(ROOT, "apps/showcase/dist");

/** Which build a page is: a Vite dev server injects its client into it. */
function buildOf(html) {
  return html.includes(DEV_CLIENT) ? "development" : "production";
}

/**
 * Serve the folder of a built showcase over HTTP/2.
 *
 * @param {string} folder The folder, as a flag gave it.
 * @param {string} flagName The flag, for the error.
 * @param {number} [port] The port; any free one when omitted.
 * @returns {Promise<{ origin: string, stop: () => Promise<void> }>}
 */
async function servedFolder(folder, flagName, port) {
  const directory = resolve(folder);
  const index = join(directory, "index.html");
  if (
    !existsSync(index) ||
    buildOf(readFileSync(index, "utf8")) !== "production"
  ) {
    throw new Error(
      `--${flagName} needs the folder of a built showcase; ${directory} ` +
        `holds no production build`
    );
  }
  const served = await serveSiteOverHttp2({ directory, port });
  return { origin: served.origin, stop: served.close };
}

/**
 * The showcase this run measures: where it is served, which build it is, and
 * the call that stops a server this script started. `--dist <folder>` measures
 * a showcase that is already built; otherwise a server already on the port is
 * used, and with neither the showcase is built and served.
 *
 * @param {number | null} logFd Where the build writes, or null for the terminal.
 * @returns {Promise<{ origin: string, build: string, stop: () => Promise<void> }>}
 */
async function showcaseSite(logFd) {
  const dist = flag("dist", undefined);
  if (dist === true) throw new Error("--dist needs a built showcase folder");
  if (dist !== undefined) {
    return { ...(await servedFolder(dist, "dist")), build: "production" };
  }
  if (await serving()) {
    const html = await fetch(`${RUNNING_ORIGIN}/`).then((res) => res.text());
    return {
      origin: RUNNING_ORIGIN,
      build: buildOf(html),
      stop: () => Promise.resolve(),
    };
  }
  buildShowcase(viteBinary(), logFd);
  return {
    ...(await servedFolder(SHOWCASE_DIST, "dist", Number(PORT))),
    build: "production",
  };
}

/**
 * The build a table-runtime run compares against: the origin of a served
 * build, or the folder of a built showcase, served over HTTP/2 for the run.
 *
 * @param {string} against An origin or a folder.
 * @returns {Promise<{ origin: string, stop: () => Promise<void> }>}
 */
async function comparisonSite(against) {
  if (!/^https?:\/\//.test(against)) return servedFolder(against, "against");
  const response = await fetch(against);
  if (!response.ok || buildOf(await response.text()) !== "production") {
    throw new Error(`Serve a production showcase at ${against}`);
  }
  return { origin: against, stop: () => Promise.resolve() };
}

/**
 * The scale page a table-runtime run opens: `--kit` names it by the kit's
 * key in the showcase matrix, `--page` by its path.
 *
 * @returns {{ route: string, kit: string | null, reference: boolean }} The
 *   path, the kit when one is named, and whether that kit is its binding's
 *   Unstyled kit, the reference the baseline matrix measures in full.
 */
function scalePage() {
  const kitFlag = flag("kit", undefined);
  const pageFlag = flag("page", undefined);
  if (kitFlag !== undefined && pageFlag !== undefined) {
    throw new Error("Give --kit or --page, not both");
  }
  if (kitFlag === undefined) {
    const route = pageFlag ?? "/mantine/scale/";
    if (typeof route !== "string" || !route.startsWith("/")) {
      throw new Error("--page needs a showcase path");
    }
    return { route, kit: null, reference: false };
  }
  const adapter = typeof kitFlag === "string" ? adapterByKey(kitFlag) : null;
  if (!adapter) {
    throw new Error(
      `--kit needs one of: ${SHOWCASE_ADAPTERS.map(({ key }) => key).join(", ")}`
    );
  }
  return {
    route: `/${pageDirOf(adapter, "scale")}/`,
    kit: adapter.key,
    reference: /(?:^|[/-])unstyled$/.test(adapter.pkg),
  };
}

const logFd = TABLE_RUNTIME ? showcaseLogFd() : null;
const site = await showcaseSite(logFd);
const ORIGIN = site.origin;
if (!JSON_OUT) {
  console.error(`measuring the showcase ${site.build} build at ${ORIGIN}\n`);
}
const BUILD = site.build;
if ((RECORD || TABLE_RUNTIME) && BUILD !== "production") {
  throw new Error(
    `:${PORT} serves the showcase dev server — a recorded run publishes ` +
      `numbers, and they come from a production build only. Stop it, or run ` +
      `\`pnpm --filter @adapttable/showcase build && pnpm --filter ` +
      `@adapttable/showcase preview --port ${PORT}\`, then re-run.`
  );
}

if (TABLE_RUNTIME) {
  let comparison = null;
  try {
    const { measureTableRuntime, summaryLines } =
      await import("./table-runtime-bench.mjs");
    const trials = Number(flag("trials", "5"));
    if (!Number.isSafeInteger(trials) || trials < 1) {
      throw new Error("--trials needs a positive integer");
    }
    const against = flag("against", undefined);
    if (against === true) {
      throw new Error("--against needs a preview origin or a built folder");
    }
    const profile = flag("profile", undefined);
    if (profile === true) throw new Error("--profile needs native or slower");
    const matrix = args.includes("--matrix");
    const { route, kit, reference } = scalePage();
    if (matrix && kit === null) throw new Error("--matrix needs --kit");
    if (against) comparison = await comparisonSite(against);
    const result = await measureTableRuntime({
      chromium,
      current: ORIGIN,
      against: comparison?.origin,
      only: ONLY,
      trials,
      retainedHeapMB,
      page: route,
      kit,
      profile,
      matrix: matrix ? { reference } : undefined,
    });
    for (const line of summaryLines(result)) console.error(line);
    const json = `${JSON.stringify(result, null, 2)}\n`;
    if (OUT_FILE) {
      mkdirSync(dirname(OUT_FILE), { recursive: true });
      writeFileSync(OUT_FILE, json);
      console.error(`wrote ${OUT_FILE}`);
    } else {
      console.log(json);
    }
  } finally {
    await comparison?.stop();
    await site.stop();
    if (logFd !== null) closeSync(logFd);
  }
  process.exit(0);
}

const chosen = (SMOKE ? SCENARIOS.filter((s) => s.smoke) : SCENARIOS).filter(
  (s) => !ONLY || s.name.toLowerCase().includes(ONLY)
);
const results = [];
let failed = 0;

/**
 * Measure a scenario twice and keep the lower heap reading.
 *
 * Collecting until the number settles fixes most of the variance, but roughly
 * one run in five on a loaded machine still comes back inflated and stays
 * there however many times it is asked to collect. A second page load clears
 * it, and since the DOM counts are identical between the two, the only thing
 * this picks between is the heap figure — the lower of which is the real one.
 */
async function measure(query, awaitPatches = 0) {
  const first = await sample(query, awaitPatches);
  const second = await sample(query, awaitPatches);
  const heapMB =
    first.heapMB === null || second.heapMB === null
      ? (first.heapMB ?? second.heapMB)
      : Math.min(first.heapMB, second.heapMB);
  return { ...first, heapMB };
}

for (const scenario of chosen) {
  const result = await measure(scenario.query, scenario.awaitPatches ?? 0);
  const failures = verdict(result, scenario.expect);
  if (failures.length) failed++;
  results.push({ ...scenario, ...result, failures });
  if (!JSON_OUT) {
    const status = failures.length ? `FAIL — ${failures.join(", ")}` : "ok";
    const burst =
      result.patchBurstMs == null
        ? ""
        : `  burst ${String(Math.round(result.patchBurstMs)).padStart(5)}ms ` +
          `(${(result.patchBurstMs / (scenario.awaitPatches ?? 1)).toFixed(2)}ms/update)`;
    console.log(
      `${failures.length ? "✗" : "✓"} ${scenario.name.padEnd(34)} ` +
        `${String(result.domRows).padStart(5)} rows  ` +
        `${String(result.domCells).padStart(6)} cells  ` +
        `${String(result.heapMB ?? "—").padStart(4)}MB  ` +
        `${String(result.interactiveMs).padStart(5)}ms${burst}  ${status}`
    );
  }
}

/**
 * The Arabic PDF export's size, and the size of the font stream inside it.
 *
 * The export page fetches a real TrueType face on the language switch and the
 * writer embeds only the glyphs the sheet drew; this reads both figures out of
 * the file a reader downloads.
 */
async function probePdfFont() {
  const browser = await chromium.launch();
  try {
    const page = await browser
      .newContext({
        viewport: { width: 1280, height: 900 },
        acceptDownloads: true,
        ignoreHTTPSErrors: true,
      })
      .then((c) => c.newPage());
    await page.goto(`${ORIGIN}/mantine/export/`);
    await page.getByRole("columnheader", { name: "Person" }).first().waitFor();
    const fontLoaded = page.waitForResponse(
      (response) =>
        response.url().includes("Amiri-Regular.ttf") && response.ok()
    );
    await page.getByRole("button", { name: "العربية" }).click();
    const fontResponse = await fontLoaded;
    const sourceFontBytes = (await fontResponse.body()).byteLength;
    const exportButton = page.getByRole("button", {
      name: "تصدير PDF",
      exact: true,
    });
    await exportButton.waitFor();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      exportButton.click(),
    ]);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const bytes = Buffer.concat(chunks);
    const text = bytes.toString("latin1");
    // `/FontFile2 N 0 R` names the embedded face; its object carries `/Length`.
    const ref = /\/FontFile2 (\d+) 0 R/.exec(text);
    const length = ref
      ? new RegExp(`(?:^|\\s)${ref[1]} 0 obj[\\s\\S]*?/Length (\\d+)`).exec(
          text
        )
      : null;
    return {
      sourceFontBytes,
      pdfBytes: bytes.byteLength,
      embeddedFontBytes: length ? Number(length[1]) : null,
    };
  } finally {
    await browser.close();
  }
}

/**
 * The rendered size of the mobile card move controls, per kit, at phone width.
 *
 * Each kit draws the up / down buttons with its own component, so each kit is
 * measured; `null` means the page drew no flat-card move control.
 */
async function probeCardMoveControls() {
  const browser = await chromium.launch();
  const sizes = {};
  try {
    for (const adapter of builtAdapters()) {
      const { key } = adapter;
      const page = await browser
        .newContext({
          viewport: { width: 375, height: 812 },
          isMobile: true,
          hasTouch: true,
          ignoreHTTPSErrors: true,
        })
        .then((c) => c.newPage());
      await page.goto(`${ORIGIN}/${pageDirOf(adapter, "row-reordering")}/`);
      const up = page
        .locator('[data-adapttable-part="row-reorder-up"]')
        .first();
      // A page with no flat-card move control is a measurement (`null`), and
      // only a timeout means that; any other failure ends the run.
      const found = await up
        .waitFor({ state: "visible", timeout: 30_000 })
        .then(
          () => true,
          (error) => {
            if (error instanceof errors.TimeoutError) return false;
            throw error;
          }
        );
      const box = found ? await up.boundingBox() : null;
      sizes[key] = box
        ? { width: Math.round(box.width), height: Math.round(box.height) }
        : null;
      await page.context().close();
    }
  } finally {
    await browser.close();
  }
  return sizes;
}

const probes = RECORD
  ? {
      pdfFont: await probePdfFont(),
      cardMoveControls: await probeCardMoveControls(),
    }
  : undefined;

if (RECORD) {
  const date = new Date().toISOString().slice(0, 10);
  const dir = join(ROOT, "scripts", "bench-runs");
  mkdirSync(dir, { recursive: true });
  const probeBrowser = await chromium.launch();
  const browserVersion = probeBrowser.version();
  await probeBrowser.close();
  const name = unusedRecordName(dir, date);
  const file = join(dir, name);
  writeFileSync(
    file,
    `${JSON.stringify(
      {
        date,
        machine: {
          platform: platform(),
          release: release(),
          cpu: cpus()[0]?.model ?? null,
          cores: cpus().length,
        },
        node: process.version,
        chromium: browserVersion,
        showcase: BUILD,
        smoke: SMOKE,
        results: results.map(({ name, query, expect, ...measured }) => ({
          name,
          query,
          expect,
          domRows: measured.domRows,
          domCells: measured.domCells,
          heapMB: measured.heapMB,
          interactiveMs: measured.interactiveMs,
          patchBurstMs: measured.patchBurstMs,
          failures: measured.failures,
        })),
        probes,
      },
      null,
      2
    )}\n`
  );
  if (!JSON_OUT) console.log(`recorded this run in scripts/bench-runs/${name}`);
}

/**
 * The first free record name for a day. A record is cited by the pages that
 * publish its numbers, so a second run the same day never replaces it.
 */
function unusedRecordName(dir, date) {
  let name = `${date}.json`;
  let n = 1;
  while (existsSync(join(dir, name))) {
    n += 1;
    name = `${date}-${n}.json`;
  }
  return name;
}

if (JSON_OUT) {
  console.log(
    JSON.stringify({ port: PORT, smoke: SMOKE, results, probes }, null, 2)
  );
} else {
  // The A/B is the headline claim: windowing renders a viewport, not a dataset.
  const on = results.find((r) => r.query.includes("virtualize=1"));
  const off = results.find((r) => r.query.includes("virtualize=0"));
  if (on && off) {
    console.log(
      `\nwindowing at 10k rows: ${Math.round(off.domRows / on.domRows)}x fewer ` +
        `DOM rows (${off.domRows} → ${on.domRows})` +
        (on.heapMB && off.heapMB
          ? `, ${off.heapMB - on.heapMB}MB less heap`
          : "")
    );
  }
  // The same claim on the other axis: a wide table renders the columns a
  // reader can see, not the ones the schema has.
  const wideOn = results.find((r) => r.query.includes("virtualizeColumns=1"));
  const wideOff = results.find(
    (r) =>
      r.query.includes("cols=500") && !r.query.includes("virtualizeColumns")
  );
  if (wideOn && wideOff) {
    console.log(
      `windowing 500 columns: ${Math.round(wideOff.domCells / wideOn.domCells)}x ` +
        `fewer DOM cells (${wideOff.domCells} → ${wideOn.domCells})`
    );
  }
  // The third A/B: the incremental engine's win over rebuilding per patch.
  const full = results.find(
    (r) => r.query.includes("patch=200") && !r.query.includes("incremental=1")
  );
  const incr = results.find((r) => r.query.includes("incremental=1"));
  if (full?.patchBurstMs != null && incr?.patchBurstMs != null) {
    const times = full.patchBurstMs / incr.patchBurstMs;
    console.log(
      `200-update burst: ${Math.round(full.patchBurstMs)}ms full rebuild → ` +
        `${Math.round(incr.patchBurstMs)}ms incremental (${times.toFixed(1)}x)`
    );
  }
  const flat = results.filter((r) => r.name.startsWith("flat count"));
  const tenK = results.find((r) => r.query.includes("virtualize=1"));
  if (flat.length > 0 && tenK) {
    const arms = [...flat, tenK].sort(
      (a, b) =>
        Number(/rows=(\d+)/.exec(a.query)[1]) -
        Number(/rows=(\d+)/.exec(b.query)[1])
    );
    console.log(
      `flat count: ${arms
        .map((r) => `${/rows=(\d+)/.exec(r.query)[1]} → ${r.domRows}`)
        .join(", ")} DOM rows`
    );
  }
  if (probes) {
    const { pdfFont, cardMoveControls } = probes;
    console.log(
      `arabic pdf: ${pdfFont.sourceFontBytes} B source face → ` +
        `${pdfFont.embeddedFontBytes ?? "?"} B embedded, ${pdfFont.pdfBytes} B file`
    );
    const boxes = Object.entries(cardMoveControls).map(
      ([kit, box]) => kit + " " + (box ? `${box.width}×${box.height}` : "—")
    );
    console.log(`card move controls: ${boxes.join(", ")}`);
  }
  console.log(
    `\n${chosen.length - failed}/${chosen.length} scenarios within expectations`
  );
}

// Leave the machine as we found it: a server this script started is this
// script's to stop, and one that was already running is not.
await site.stop();

process.exit(failed ? 1 : 0);
