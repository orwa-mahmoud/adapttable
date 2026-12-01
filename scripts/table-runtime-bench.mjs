import assert from "node:assert/strict";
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
const TIMEOUT = 30_000;
const FRAME_STEPS = 12;
const MONEY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const part = (name) => `[data-adapttable-part="${name}"]`;

const SCENARIOS = [
  ...Object.keys(LAYOUTS).flatMap((layout) => [
    { rows: 100, cols: 10, layout, pageSize: PAGE_SIZE, windowed: false },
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

function label({ layout, rows, cols, windowed, pageSize, columnsWindowed }) {
  const renderMode = windowed ? "windowed" : "direct";
  const mode = pageSize ? "paged" : renderMode;
  return [layout, `${rows}x${cols}`, mode, columnsWindowed && "column window"]
    .filter(Boolean)
    .join(" ");
}

function query({ rows, cols, windowed, pageSize, columnsWindowed }) {
  return new URLSearchParams({
    rows,
    cols,
    virtualize: Number(windowed),
    ...(pageSize ? { pageSize } : { all: 1 }),
    ...(columnsWindowed && { virtualizeColumns: 1 }),
  });
}

function percentile(samples, proportion) {
  const index = Math.ceil(samples.length * proportion) - 1;
  return Number(samples.toSorted((a, b) => a - b)[index].toFixed(2));
}

async function confirmFirstRow(items, person) {
  await expect(items.first()).toContainText(person.name, { timeout: TIMEOUT });
  await expect(items.first()).toContainText(MONEY.format(person.budget), {
    timeout: TIMEOUT,
  });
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

async function interactions(page, items, { layout }, data) {
  const results = {};
  const time = async (name, action, verify) => {
    results[name] = await timeAction(page, action, verify);
  };
  const next = page.getByRole("button", { name: "Next page", exact: true });
  await time(
    "page",
    () => next.click(),
    () => confirmFirstRow(items, data[PAGE_SIZE])
  );
  await page
    .getByRole("button", { name: "Previous page", exact: true })
    .click();
  await confirmFirstRow(items, data[0]);

  const first = { ...data[0], budget: SCALE_UPDATED_BUDGET };
  await time(
    "update",
    () => page.getByRole("button", { name: "Update first row" }).click(),
    () => confirmFirstRow(items, first)
  );

  await time(
    "sort",
    async () => {
      if (layout === "mobile") {
        await page
          .getByRole("combobox", { name: "Sort by", exact: true })
          .click();
        await page.getByRole("option", { name: "Budget", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "Sort by: Budget" }).click();
      }
    },
    () => confirmFirstRow(items, first)
  );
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

async function scroll(page, selector, scenario, data) {
  const root = page
    .locator(part(scenario.layout === "desktop" ? "scroll-box" : "cards"))
    .first();
  const before = await root.evaluate((node) => ({
    y: window.scrollY,
    x: node.scrollLeft,
  }));
  const { width, height } = LAYOUTS[scenario.layout];
  await page.mouse.move(Math.floor(width / 2), Math.floor(height * 0.72));
  // Start the frame observer with the wheel input to include compositor work.
  const recording = page.evaluate(
    async ({ frameSteps, selector }) => {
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
          .elementFromPoint(window.innerWidth / 2, window.innerHeight * 0.72)
          ?.closest(selector);
        if (!coversViewport) gaps += 1;
      }
      return { frames, gaps };
    },
    { frameSteps: FRAME_STEPS, selector }
  );
  const horizontal = scenario.cols === 100;
  for (let step = 0; step < 4; step += 1) {
    await page.mouse.wheel(horizontal ? 350 : 0, horizontal ? 0 : 370);
  }
  const { frames, gaps } = await recording;
  await expect
    .poll(
      () =>
        root.evaluate(
          (node, horizontalAxis) =>
            horizontalAxis ? node.scrollLeft : window.scrollY,
          horizontal
        ),
      { timeout: TIMEOUT }
    )
    .toBeGreaterThan(horizontal ? before.x : before.y);
  if (!horizontal) {
    await expect
      .poll(
        async () => {
          const visible = await page.evaluate((rowSelector) => {
            const row = document
              .elementFromPoint(
                window.innerWidth / 2,
                window.innerHeight * 0.72
              )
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
          }, selector);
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

async function sample(browser, origin, scenario, rate, data, retainedHeapMB) {
  const context = await browser.newContext({
    viewport: LAYOUTS[scenario.layout],
    locale: "en-US",
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(() =>
      performance.setResourceTimingBufferSize(2000)
    );
    page.setDefaultTimeout(TIMEOUT);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await page.goto(
      new URL(`/mantine/scale/?${query(scenario)}`, origin).href,
      {
        waitUntil: "commit",
        timeout: TIMEOUT,
      }
    );
    const selector = part(scenario.layout === "mobile" ? "card" : "row");
    const items = page.locator(selector);
    const rows = await firstRows(page, items, data[0]);
    const throughFirstRows = await markPhase(page, 0, rows.frame);
    const domRows = await items.count();
    assert(
      domRows > 0 &&
        (scenario.windowed
          ? domRows < scenario.rows
          : domRows === (scenario.pageSize ?? scenario.rows)),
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
    const measured = scenario.pageSize
      ? await interactions(page, items, scenario, data)
      : { scroll: await scroll(page, selector, scenario, data) };
    // Return to the first row after scrolling before reading the retained heap.
    if (!scenario.pageSize) {
      if (scenario.layout === "desktop") {
        await page
          .locator(part("scroll-box"))
          .first()
          .evaluate((node) => {
            node.scrollLeft = 0;
          });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await confirmFirstRow(items, data[0]);
    }
    return {
      firstRowsMs: rows.discovered,
      firstRowsFrameMs: rows.frame,
      domRows,
      domCells,
      reportedRows,
      heapMB: await retainedHeapMB(page),
      throughFirstRows,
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
    "heapMB",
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
  };
}

export async function measureTableRuntime({
  chromium,
  current,
  against,
  only,
  trials,
  retainedHeapMB,
}) {
  const chosen = SCENARIOS.filter((scenario) => label(scenario).includes(only));
  assert(chosen.length, `No table runtime cases match "${only}"`);
  const origins = against ? [against, current] : [current];
  const results = [];
  const browser = await chromium.launch();
  try {
    for (const scenario of chosen) {
      const data = makeBigList(scenario.rows);
      for (const [profile, rate] of Object.entries(CPU_PROFILES)) {
        const samples = origins.map(() => []);
        for (let trial = 0; trial < trials; trial += 1) {
          for (let position = 0; position < origins.length; position += 1) {
            const index = (position + trial) % origins.length;
            samples[index].push(
              await sample(
                browser,
                origins[index],
                scenario,
                rate,
                data,
                retainedHeapMB
              )
            );
          }
        }
        results.push({
          case: label(scenario),
          query: query(scenario).toString(),
          profile,
          rate,
          arms: samples.map((arm, index) => ({
            origin: origins[index],
            summary: summarize(arm),
            samples: arm,
          })),
        });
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
