import assert from "node:assert/strict";
import { writeSync } from "node:fs";
import { cpus, platform, release } from "node:os";

import { expect } from "@playwright/test";

import {
  makeBigList,
  SCALE_UPDATED_BUDGET,
} from "../apps/showcase/src/shared/scaleScenario.ts";

const LAYOUTS = {
  desktop: { width: 1280, height: 900 },
  mobile: { width: 390, height: 844 },
};
const CPU_PROFILES = { native: 1, slower: 4 };
const PAGE_SIZE = 25;
const TIMEOUT = 60_000;
const FRAME_STEPS = 12;
const BOUNDED_HEIGHT = 420;
const FIXED_HEIGHTS = { desktop: 80, mobile: 560 };
const MONEY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const part = (name) => `[data-adapttable-part="${name}"]`;

const SCENARIOS = [
  ...Object.keys(LAYOUTS).flatMap((layout) => [
    {
      rows: 100,
      cols: 10,
      layout,
      pageSize: PAGE_SIZE,
      windowed: false,
      benchControls: true,
    },
    ...[250, 1000].flatMap((rows) =>
      [false, true].map((windowed) => ({ rows, cols: 10, layout, windowed }))
    ),
    { rows: 10_000, cols: 12, layout, windowed: true },
  ]),
  ...[false, true].map((columnsWindowed) => ({
    rows: 5000,
    cols: 100,
    layout: "desktop",
    windowed: true,
    columnsWindowed,
  })),
];

const FIXED_SCENARIOS = Object.keys(LAYOUTS).flatMap((layout) => {
  const fixedRowHeight = FIXED_HEIGHTS[layout];
  const fixed = { layout, cols: 10, fixedRowHeight, benchControls: true };
  const bounded = {
    ...fixed,
    rows: 1000,
    windowed: true,
    maxHeight: BOUNDED_HEIGHT,
  };
  return [
    ...[250, 1000].flatMap((rows) => [
      ...[false, true].map((windowed) => ({ ...fixed, rows, windowed })),
      ...(rows === bounded.rows ? [] : [{ ...bounded, rows }]),
    ]),
    bounded,
    { ...bounded, benchControls: false },
    { ...bounded, windowed: false, benchControls: false },
    { ...bounded, fixedRowHeight: undefined, variableHeight: true },
    ...(layout === "mobile"
      ? [4, 12].map((overscan) => ({ ...bounded, touch: true, overscan }))
      : []),
  ];
});

const THRESHOLD_ROWS = [100, 250, 500, 1000];
const THRESHOLD_SCENARIOS = Object.keys(LAYOUTS).flatMap((layout) =>
  THRESHOLD_ROWS.flatMap((rows) =>
    [false, true].map((windowed) => ({
      layout,
      cols: 10,
      rows,
      windowed,
      maxHeight: BOUNDED_HEIGHT,
      benchControls: false,
      fixedRowHeight: FIXED_HEIGHTS[layout],
      threshold: true,
      // Phone cards scroll inside the bounded box; wheel input does not move
      // every binding's scroll root (Angular's phone list stalls at trial 1).
      ...(layout === "mobile" && { touch: true, overscan: 4 }),
    }))
  )
);

/**
 * Automatic versus direct on the same bounded fixture. `virtualize=auto`.
 * Phones are measured at 100 and at 1,000 rows. Desktops stay at 1,000.
 */
const AUTOMATIC_SCENARIOS = ["desktop", "mobile"].flatMap((layout) => {
  const counts = layout === "desktop" ? [1000] : [100, 1000];
  return counts.flatMap((rows) => {
    const shared = {
      layout,
      cols: 10,
      rows,
      maxHeight: BOUNDED_HEIGHT,
      benchControls: false,
      fixedRowHeight: FIXED_HEIGHTS[layout],
      automaticCompare: true,
    };
    return [
      { ...shared, windowed: false },
      { ...shared, windowed: "auto" },
    ];
  });
});

const WINDOW_SCENARIOS = [
  ...THRESHOLD_SCENARIOS,
  ...FIXED_SCENARIOS,
  ...SCENARIOS.filter(({ cols }) => cols === 100).map((scenario) => ({
    ...scenario,
    maxHeight: BOUNDED_HEIGHT,
    benchControls: true,
  })),
];

function renderMode(windowed) {
  if (windowed === "auto") return "auto";
  if (windowed) return "windowed";
  return "direct";
}

function label(scenario) {
  const { layout, rows, cols, windowed, pageSize, columnsWindowed } = scenario;
  const mode = pageSize ? "paged" : renderMode(windowed);
  return [
    layout,
    scenario.automaticCompare && "automatic",
    scenario.threshold && "threshold",
    `${rows}x${cols}`,
    mode,
    columnsWindowed && "column window",
    scenario.fixedRowHeight && "fixed",
    scenario.variableHeight && "variable height",
    scenario.maxHeight && "bounded",
    scenario.benchControls === false && "scroll only",
    scenario.touch && `touch overscan ${scenario.overscan}`,
  ]
    .filter(Boolean)
    .join(" ");
}

function query(scenario) {
  const { rows, cols, windowed, pageSize, columnsWindowed } = scenario;
  return new URLSearchParams({
    rows,
    cols,
    virtualize: windowed === "auto" ? "auto" : Number(windowed),
    ...(pageSize ? { pageSize } : { all: 1 }),
    ...(columnsWindowed && { virtualizeColumns: 1 }),
    ...(scenario.fixedRowHeight && { fixedRowHeight: scenario.fixedRowHeight }),
    ...(scenario.variableHeight && { rowHeight: 1 }),
    ...(scenario.maxHeight && { maxHeight: scenario.maxHeight }),
    ...(scenario.overscan === undefined ? {} : { overscan: scenario.overscan }),
    ...(scenario.benchControls && { benchControls: 1 }),
  });
}

function percentile(samples, proportion) {
  const index = Math.ceil(samples.length * proportion) - 1;
  return Number(samples.toSorted((a, b) => a - b)[index].toFixed(2));
}

async function confirmRow(row, person) {
  await expect(row).toContainText(person.name, { timeout: TIMEOUT });
  await expect(row).toContainText(MONEY.format(person.budget), {
    timeout: TIMEOUT,
  });
}

function confirmFirstRow(items, person) {
  return confirmRow(items.first(), person);
}

async function firstRows(page, items, person) {
  await items.first().waitFor({ state: "visible", timeout: TIMEOUT });
  const timings = await page.evaluate(async () => {
    const discovered = performance.now();
    await new Promise(requestAnimationFrame);
    const frame = await new Promise(requestAnimationFrame);
    return { discovered, frame };
  });
  await confirmFirstRow(items, person);
  return timings;
}

const WINDOW_CHUNK = String.raw`\/assets\/(?:windowLoader|virtualize)-[^/]+\.js$`;

/**
 * Wait until the mounted rows match the arm, and stamp the first windowed frame.
 *
 * @param page - The open page.
 * @param selector - The row or card part.
 * @param scenario - The arm. A truthy `windowed` waits for a short list.
 * @returns The frame time from navigation, or null when the arm stays direct.
 */
async function waitForMountedMode(page, selector, scenario) {
  return page.evaluate(
    async ({ selector, wantWindow, total, direct }) => {
      const deadline = performance.now() + 90_000;
      while (performance.now() < deadline) {
        const count = document.querySelectorAll(selector).length;
        if (wantWindow && count > 0 && count < total) return performance.now();
        if (!wantWindow && count === direct) return null;
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });
      }
      return null;
    },
    {
      selector,
      wantWindow: Boolean(scenario.windowed),
      total: scenario.rows,
      direct: scenario.pageSize ?? scenario.rows,
    }
  );
}

/**
 * Cold window-chunk timings: request to response end, and to the windowed frame.
 *
 * @param page - The open page.
 * @param firstWindowedFrameMs - When the short list first painted, or null.
 * @returns One record per window chunk fetched in this document.
 */
async function windowChunks(page, firstWindowedFrameMs) {
  return page.evaluate(
    ({ firstWindowedFrameMs, pattern }) => {
      const chunk = new RegExp(pattern);
      return performance
        .getEntriesByType("resource")
        .filter((entry) => chunk.test(new URL(entry.name).pathname))
        .map((entry) => ({
          path: new URL(entry.name).pathname,
          initiator: entry.initiatorType ?? "script",
          requestStart: entry.requestStart,
          responseEnd: entry.responseEnd,
          loadMs: Number((entry.responseEnd - entry.requestStart).toFixed(2)),
          toFirstWindowedFrameMs:
            firstWindowedFrameMs == null
              ? null
              : Number((firstWindowedFrameMs - entry.requestStart).toFixed(2)),
          transferBytes: entry.transferSize,
          encodedBytes: entry.encodedBodySize,
          decodedBytes: entry.decodedBodySize,
        }));
    },
    { firstWindowedFrameMs, pattern: WINDOW_CHUNK }
  );
}

/** The largest window chunk is the module the table waited on. */
function headlineChunk(chunks) {
  return chunks.toSorted((a, b) => b.decodedBytes - a.decodedBytes)[0] ?? null;
}

async function markPhase(page, start, end = Number.MAX_VALUE) {
  return page.evaluate(
    ({ start, end }) => {
      const entries = [
        ...performance.getEntriesByType("resource"),
        ...performance.getEntriesByType("navigation"),
      ];
      return entries
        .filter(
          (entry) => entry.responseEnd > start && entry.responseEnd <= end
        )
        .map((entry) => ({
          path: new URL(entry.name).pathname,
          initiator: entry.initiatorType ?? "navigation",
          transferBytes: entry.transferSize,
          encodedBytes: entry.encodedBodySize,
          decodedBytes: entry.decodedBodySize,
        }));
    },
    { start, end }
  );
}

async function timeAction(page, action, verify) {
  const started = await page.evaluate(() => performance.now());
  await action();
  await verify();
  const finished = await page.evaluate(() => performance.now());
  return { ms: Number((finished - started).toFixed(2)), started };
}

async function sortByBudget(page, layout) {
  if (layout === "mobile") {
    await page.getByRole("combobox", { name: "Sort by", exact: true }).click();
    await page.getByRole("option", { name: "Budget", exact: true }).click();
  } else {
    await page.getByRole("button", { name: "Sort by: Budget" }).click();
  }
}

async function updateAndSort(page, items, layout, data, first) {
  const verify = () => confirmFirstRow(items, first);
  const next = data
    .slice(1)
    .reduce((lowest, row) => (row.budget < lowest.budget ? row : lowest));
  return {
    update: await timeAction(
      page,
      () => page.getByRole("button", { name: "Update first row" }).click(),
      verify
    ),
    sort: await timeAction(
      page,
      () => sortByBudget(page, layout),
      async () => {
        await verify();
        await confirmRow(items.nth(1), next);
      }
    ),
  };
}

async function interactions(page, items, { layout }, data) {
  const updateFirst = page.getByRole("button", { name: "Update first row" });
  if (!(await updateFirst.isVisible().catch(() => false))) {
    return { ms: {} };
  }
  const results = {};
  const time = async (name, action, verify) => {
    results[name] = await timeAction(page, action, verify);
  };
  const next = page.getByRole("button", { name: "Next page", exact: true });
  if (await next.isVisible().catch(() => false)) {
    await time(
      "page",
      () => next.click(),
      () => confirmFirstRow(items, data[PAGE_SIZE])
    );
    await page
      .getByRole("button", { name: "Previous page", exact: true })
      .click();
    await confirmFirstRow(items, data[0]);
  }

  const first = { ...data[0], budget: SCALE_UPDATED_BUDGET };
  Object.assign(results, await updateAndSort(page, items, layout, data, first));
  const search = data.find((person) => person.name !== first.name).name;
  const firstMatch = data
    .filter((person) => person.name.includes(search))
    .toSorted((a, b) => a.budget - b.budget)[0];
  const searchbox = page.getByRole("searchbox", {
    name: "Search",
    exact: true,
  });
  await time(
    "search",
    () => searchbox.fill(search),
    () => confirmFirstRow(items, firstMatch)
  );
  await searchbox.fill("");
  await confirmFirstRow(items, first);

  const cell = items.first().locator(part("edit-cell-activate"));
  const editor = items.first().locator(part("edit-cell-editor"));
  const verifyEditor = () =>
    expect(editor).toHaveValue(String(first.budget), { timeout: TIMEOUT });
  await time(
    "firstFeature",
    async () => {
      await page.getByRole("button", { name: "Enable cell editing" }).click();
      await cell.dblclick();
    },
    verifyEditor
  );
  const firstUseResources = await markPhase(page, results.firstFeature.started);
  await editor.press("Escape");
  await time("warmFeature", () => cell.dblclick(), verifyEditor);
  return {
    ms: Object.fromEntries(
      Object.entries(results).map(([name, result]) => [name, result.ms])
    ),
    firstUseResources,
  };
}

async function scrollTarget(page, scenario) {
  const box = page.locator(part("scroll-box"));
  if (
    (scenario.layout === "desktop" || scenario.maxHeight) &&
    (await box.count()) > 0
  ) {
    const first = box.first();
    const scrollable = await first.evaluate(
      (node) => node.scrollHeight > node.clientHeight + 1
    );
    if (scrollable || scenario.layout === "desktop") {
      return { root: first, bounded: true };
    }
  }
  if (scenario.layout === "mobile") {
    // A binding may bound the card list itself rather than a scroll box
    // around it (Angular's phone list is its own scroller).
    const cards = page.locator(part("cards")).first();
    const scrolls = await cards.evaluate(
      (node) => node.scrollHeight > node.clientHeight + 1
    );
    return { root: cards, bounded: scrolls };
  }
  return { root: box.first(), bounded: false };
}

async function scroll(page, cdp, selector, scenario, data) {
  const { root, bounded } = await scrollTarget(page, scenario);
  const horizontal = scenario.cols === 100;
  const offset = () =>
    root.evaluate(
      (node, { horizontal, bounded }) => {
        if (horizontal) return Math.abs(node.scrollLeft);
        return bounded ? node.scrollTop : window.scrollY;
      },
      { horizontal, bounded }
    );
  const before = await offset();
  const point = await root.evaluate((node, bounded) => {
    if (!bounded) return { x: innerWidth / 2, y: innerHeight * 0.72 };
    const bounds = node.getBoundingClientRect();
    return {
      x: (Math.max(bounds.left, 0) + Math.min(bounds.right, innerWidth)) / 2,
      y: (Math.max(bounds.top, 0) + Math.min(bounds.bottom, innerHeight)) / 2,
    };
  }, bounded);
  if (!scenario.touch) await page.mouse.move(point.x, point.y);
  // Start the frame observer with the wheel input to include compositor work.
  const recording = page.evaluate(
    async ({ frameSteps, selector, point }) => {
      const frames = [];
      let gaps = 0;
      let last = performance.now();
      for (let frame = 0; frame < frameSteps; frame += 1) {
        const now = await new Promise((resolve) =>
          requestAnimationFrame(resolve)
        );
        frames.push(now - last);
        last = now;
        const coversViewport = document
          .elementFromPoint(point.x, point.y)
          ?.closest(selector);
        if (!coversViewport) gaps += 1;
      }
      return { frames, gaps };
    },
    { frameSteps: FRAME_STEPS, selector, point }
  );
  if (scenario.touch) {
    await cdp.send("Input.synthesizeScrollGesture", {
      ...point,
      yDistance: -1480,
      speed: 7400,
      gestureSourceType: "touch",
      preventFling: true,
    });
  } else {
    for (let step = 0; step < 4; step += 1) {
      await page.mouse.wheel(horizontal ? 350 : 0, horizontal ? 0 : 370);
    }
  }
  const { frames, gaps } = await recording;
  await expect.poll(offset, { timeout: TIMEOUT }).toBeGreaterThan(before);
  if (!horizontal) {
    await expect
      .poll(
        async () => {
          const visible = await page.evaluate(
            ({ rowSelector, point }) => {
              const row = document
                .elementFromPoint(point.x, point.y)
                ?.closest(rowSelector);
              if (!row) return null;
              const position =
                row.getAttribute("aria-posinset") ??
                row.getAttribute("aria-rowindex");
              const windowIndex = row.getAttribute("data-index");
              let index = Array.from(
                document.querySelectorAll(rowSelector)
              ).indexOf(row);
              if (position !== null) index = Number(position) - 1;
              else if (windowIndex !== null) index = Number(windowIndex);
              return { index, text: row.textContent };
            },
            { rowSelector: selector, point }
          );
          if (!visible || visible.index < 1) return false;
          const expected = data[visible.index];
          return Boolean(expected && visible.text.includes(expected.name));
        },
        { timeout: TIMEOUT }
      )
      .toBe(true);
  }
  return {
    frameP95Ms: percentile(frames.slice(1), 0.95),
    frameMaxMs: percentile(frames.slice(1), 1),
    viewportGapFrames: gaps,
  };
}

async function resetScroll(page, items, scenario, first) {
  const { root } = await scrollTarget(page, scenario);
  await root.evaluate((node) => node.scrollTo(0, 0));
  await page.evaluate(() => window.scrollTo(0, 0));
  await confirmFirstRow(items, first);
}

async function windowInteractions(page, cdp, items, selector, scenario, data) {
  const immediate = await scroll(page, cdp, selector, scenario, data);
  await resetScroll(page, items, scenario, data[0]);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  const settled = await scroll(page, cdp, selector, scenario, data);
  await resetScroll(page, items, scenario, data[0]);
  const actions = scenario.benchControls
    ? await updateAndSort(page, items, scenario.layout, data, {
        ...data[0],
        budget: SCALE_UPDATED_BUDGET,
      })
    : undefined;
  return {
    scroll: immediate,
    settledScroll: settled,
    ...(actions && {
      ms: Object.fromEntries(
        Object.entries(actions).map(([key, value]) => [key, value.ms])
      ),
    }),
  };
}

async function sample(
  browser,
  origin,
  scenario,
  rate,
  data,
  retainedHeapMB,
  route
) {
  const context = await browser.newContext({
    viewport: LAYOUTS[scenario.layout],
    hasTouch: scenario.touch,
    locale: "en-US",
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(() =>
      performance.setResourceTimingBufferSize(2000)
    );
    const throttle = rate > 1 ? TIMEOUT * 2 : TIMEOUT;
    page.setDefaultTimeout(throttle);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await page.goto(new URL(`${route}?${query(scenario)}`, origin).href, {
      waitUntil: "commit",
      timeout: TIMEOUT,
    });
    const selector = part(scenario.layout === "mobile" ? "card" : "row");
    const items = page.locator(selector);
    const rows = await firstRows(page, items, data[0]);
    const firstWindowedFrameMs = await waitForMountedMode(
      page,
      selector,
      scenario
    );
    const throughFirstRows = await markPhase(page, 0, rows.frame);
    const coldWindow = await windowChunks(page, firstWindowedFrameMs);
    const chunk = headlineChunk(coldWindow);
    const domRows = await items.count();
    const directDomOk = scenario.pageSize
      ? domRows === scenario.pageSize || domRows === scenario.rows
      : domRows === scenario.rows;
    assert(
      domRows > 0 &&
        (scenario.windowed ? domRows < scenario.rows : directDomOk),
      `Unexpected mounted row count ${domRows} for ${label(scenario)}`
    );
    const reportedRows =
      scenario.layout === "desktop"
        ? await page.locator("table").first().getAttribute("aria-rowcount")
        : await items.first().getAttribute("aria-setsize");
    const cellPart = scenario.layout === "desktop" ? "cell" : "card-value";
    const domCells = await page
      .locator(`${selector} ${part(cellPart)}`)
      .count();
    const listPart = scenario.layout === "desktop" ? "tbody" : "cards";
    const listHeight = scenario.fixedRowHeight
      ? await page
          .locator(part(listPart))
          .first()
          .evaluate((node) => node.getBoundingClientRect().height)
      : undefined;
    const measured = scenario.pageSize
      ? await interactions(page, items, scenario, data)
      : await windowInteractions(page, cdp, items, selector, scenario, data);
    return {
      firstRowsMs: rows.discovered,
      firstRowsFrameMs: rows.frame,
      domRows,
      domCells,
      listHeight,
      reportedRows,
      heapMB: await retainedHeapMB(page),
      throughFirstRows,
      coldWindow,
      coldChunkLoadMs: chunk?.loadMs ?? null,
      coldChunkToFrameMs: chunk?.toFirstWindowedFrameMs ?? null,
      firstWindowedFrameMs,
      ...measured,
    };
  } finally {
    await context.close();
  }
}

function summarize(samples) {
  const fields = [
    "firstRowsMs",
    "firstRowsFrameMs",
    "domRows",
    "domCells",
    "listHeight",
    "heapMB",
    "coldChunkLoadMs",
    "coldChunkToFrameMs",
    "firstWindowedFrameMs",
  ];
  const metrics = (rows, keys) =>
    Object.fromEntries(
      keys.map((key) => {
        const values = rows.map((row) => row[key]).filter(Number.isFinite);
        return [
          key,
          values.length > 0
            ? {
                median: percentile(values, 0.5),
                p95: percentile(values, 0.95),
              }
            : null,
        ];
      })
    );
  return {
    ...metrics(samples, fields),
    ...(samples[0].ms && {
      interactions: metrics(
        samples.map((s) => s.ms),
        Object.keys(samples[0].ms)
      ),
    }),
    ...(samples[0].scroll && {
      scroll: metrics(
        samples.map((s) => s.scroll),
        Object.keys(samples[0].scroll)
      ),
    }),
    ...(samples[0].settledScroll && {
      settledScroll: metrics(
        samples.map((s) => s.settledScroll),
        Object.keys(samples[0].settledScroll)
      ),
    }),
  };
}

function thresholdGroupKey(scenario) {
  if (!scenario.threshold && !scenario.automaticCompare) return undefined;
  return [
    scenario.automaticCompare ? "automatic" : "threshold",
    scenario.layout,
    scenario.rows,
    scenario.cols,
    scenario.maxHeight ?? "",
    scenario.fixedRowHeight ?? "",
    scenario.variableHeight ?? "",
    scenario.benchControls === false,
  ].join("\0");
}

/** Threshold arms share a run and take turns. Every other case runs alone. */
function scenarioGroups(chosen) {
  const groups = [];
  const paired = new Map();
  for (const scenario of chosen) {
    const key = thresholdGroupKey(scenario);
    if (key === undefined) {
      groups.push([scenario]);
      continue;
    }
    const existing = paired.get(key);
    if (existing) existing.push(scenario);
    else {
      const group = [scenario];
      paired.set(key, group);
      groups.push(group);
    }
  }
  return groups;
}

function selectedScenarios(only) {
  const scenarios = only
    ? [...SCENARIOS, ...WINDOW_SCENARIOS, ...AUTOMATIC_SCENARIOS]
    : SCENARIOS;
  const needles = only === "" ? [""] : only.split("|");
  return scenarios.filter((scenario) =>
    needles.some((part) => label(scenario).includes(part))
  );
}

async function sampleGroup(group, options) {
  const {
    browser,
    profile,
    rate,
    origins,
    trials,
    data,
    retainedHeapMB,
    route,
  } = options;
  const samples = group.map(() => origins.map(() => []));
  for (let trial = 0; trial < trials; trial += 1) {
    const order = trial % 2 === 0 ? group : [...group].toReversed();
    for (const scenario of order) {
      const member = group.indexOf(scenario);
      for (let position = 0; position < origins.length; position += 1) {
        const index = (position + trial) % origins.length;
        writeSync(2, `${label(scenario)} ${profile} trial ${trial + 1}\n`);
        samples[member][index].push(
          await sample(
            browser,
            origins[index],
            scenario,
            rate,
            data,
            retainedHeapMB,
            route
          )
        );
      }
    }
  }
  return samples;
}

function recordedGroup(group, samples, profile, rate, origins) {
  return group.map((scenario, member) => ({
    case: label(scenario),
    query: query(scenario).toString(),
    profile,
    rate,
    arms: samples[member].map((arm, index) => ({
      origin: origins[index],
      summary: summarize(arm),
      samples: arm,
    })),
  }));
}

export async function measureTableRuntime({
  chromium,
  current,
  against,
  only,
  trials,
  retainedHeapMB,
  page: route = "/mantine/scale/",
}) {
  const chosen = selectedScenarios(only);
  assert(chosen.length, `No table runtime cases match "${only}"`);
  const origins = against ? [against, current] : [current];
  const results = [];
  const browser = await chromium.launch();
  try {
    for (const group of scenarioGroups(chosen)) {
      const data = makeBigList(group[0].rows);
      for (const [profile, rate] of Object.entries(CPU_PROFILES)) {
        const samples = await sampleGroup(group, {
          browser,
          profile,
          rate,
          origins,
          trials,
          data,
          retainedHeapMB,
          route,
        });
        results.push(...recordedGroup(group, samples, profile, rate, origins));
      }
    }
    return {
      environment: {
        node: process.version,
        chromium: browser.version(),
        platform: platform(),
        release: release(),
        cpu: cpus()[0]?.model,
        cores: cpus().length,
        trials,
      },
      results,
    };
  } finally {
    await browser.close();
  }
}
