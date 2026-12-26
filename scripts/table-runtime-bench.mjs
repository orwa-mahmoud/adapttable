import assert from "node:assert/strict";
import { writeSync } from "node:fs";
import { cpus, platform, release } from "node:os";

import { expect } from "@playwright/test";

import {
  makeBigList,
  SCALE_EDITING_LABEL,
  SCALE_PAGE_SIZE,
  SCALE_UPDATE_LABEL,
  SCALE_UPDATED_BUDGET,
} from "../apps/showcase/src/shared/scaleScenario.ts";

const LAYOUTS = {
  desktop: { width: 1280, height: 900 },
  mobile: { width: 390, height: 844 },
};
const CPU_PROFILES = { native: 1, slower: 4 };
const PAGE_SIZE = SCALE_PAGE_SIZE;
const TIMEOUT = 60_000;
const FRAME_STEPS = 12;
const BOUNDED_HEIGHT = 420;
const FIXED_HEIGHTS = { desktop: 80, mobile: 560 };
/** The column count of the wide cases, which scroll sideways. */
const WIDE_COLS = 100;
const MONEY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const part = (name) => `[data-adapttable-part="${name}"]`;

/**
 * Chromium resolves no host but the one the bench serves from. The showcase
 * links web fonts from another site in a stylesheet that blocks rendering, so
 * a first-rows time would otherwise carry that site's answer time, a few
 * hundred milliseconds that change with the network. Unresolved, the request
 * fails at once and the page draws with its fallback fonts.
 */
const LOCAL_ONLY = "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost";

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
    cols: WIDE_COLS,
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
 * A row count below the binding's own draws every row in both arms, so a
 * search for that count needs a build whose table windows from the first row.
 */
const AUTOMATIC_SCENARIOS = Object.keys(LAYOUTS).flatMap((layout) =>
  THRESHOLD_ROWS.flatMap((rows) =>
    [false, "auto"].map((windowed) => ({
      layout,
      cols: 10,
      rows,
      windowed,
      maxHeight: BOUNDED_HEIGHT,
      benchControls: false,
      fixedRowHeight: FIXED_HEIGHTS[layout],
      automaticCompare: true,
    }))
  )
);

/**
 * The baseline matrix, per layout: what every kit is measured on, and what a
 * binding's Unstyled kit, its reference, is measured on besides. Every case
 * shows the page's update button, so each one times an update and a sort, and
 * every unpaged case scrolls a box of the same height in all three bindings.
 */
function matrixScenarios({ reference }) {
  return Object.keys(LAYOUTS).flatMap((layout) => {
    const shared = { cols: 10, layout, benchControls: true };
    const paged = {
      ...shared,
      rows: 100,
      pageSize: PAGE_SIZE,
      windowed: false,
    };
    const boxed = { ...shared, rows: 1000, maxHeight: BOUNDED_HEIGHT };
    const windowed = { ...boxed, windowed: true };
    if (!reference) return [paged, windowed];
    return [
      paged,
      { ...boxed, windowed: false },
      windowed,
      { ...windowed, rows: 10_000, cols: 12 },
    ];
  });
}

const WINDOW_SCENARIOS = [
  ...THRESHOLD_SCENARIOS,
  ...FIXED_SCENARIOS,
  ...SCENARIOS.filter(({ cols }) => cols === WIDE_COLS).map((scenario) => ({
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

const WINDOW_CHUNK = String.raw`\/assets\/(?:windowLoader|virtualize|AutoWindow)-[^/]+\.js$`;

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

/** The input events that can start an action the bench times. */
const INPUT_EVENTS = ["pointerdown", "keydown", "input", "change"];

/** What a row or card must show: the person's name and budget. */
function shows(index, person) {
  return { index, texts: [person.name, MONEY.format(person.budget)] };
}

/**
 * Runs in the page, before the action: start watching for the first input
 * event and, once per frame, for the rows or cards to show the goal.
 *
 * @param goal - See `timeAction`, plus the editor part, the input events to
 *   watch and the time allowed.
 * @returns A watch whose `done` settles with the time in milliseconds and
 *   when the input arrived, or with the reason nothing could be timed.
 */
function watchResultInPage({
  selector,
  rows = [],
  editorDigits,
  editorPart,
  events,
  timeout,
}) {
  const editorHolds = (row) => {
    const editor = row?.querySelector(editorPart);
    const field = editor?.matches("input, textarea, select")
      ? editor
      : editor?.querySelector("input, textarea, select");
    return (field?.value ?? "").replaceAll(/[^\d.-]/g, "") === editorDigits;
  };
  const met = () => {
    const items = document.querySelectorAll(selector);
    const rowsShown = rows.every(({ index, texts }) => {
      const text = items[index]?.textContent ?? "";
      return texts.every((wanted) => text.includes(wanted));
    });
    return rowsShown && (editorDigits === undefined || editorHolds(items[0]));
  };
  if (met()) {
    return {
      done: Promise.resolve({
        error: "the result was on screen before the action",
      }),
    };
  }
  let input = null;
  const stamp = () => {
    input ??= performance.now();
  };
  const watch = (method) => {
    for (const type of events) window[method](type, stamp, { capture: true });
  };
  watch("addEventListener");
  const latest = performance.now() + timeout;
  const done = new Promise((resolve) => {
    const frame = () => {
      const now = performance.now();
      if (input !== null && met()) {
        watch("removeEventListener");
        resolve({ started: input, ms: Number((now - input).toFixed(2)) });
      } else if (now > latest) {
        watch("removeEventListener");
        resolve({
          error:
            input === null
              ? "no input event reached the page"
              : "the table never showed the result",
        });
      } else {
        requestAnimationFrame(frame);
      }
    };
    requestAnimationFrame(frame);
  });
  return { done };
}

/**
 * Time one action inside the page, from the first input event it sends to the
 * first frame in which the table shows its result.
 *
 * The page watches for both itself, once per frame, and the watch is in
 * place before the action starts, so the time is the table's own: no polling
 * interval of the driver rounds it, and the driver's work before the input
 * arrives is left out. The result must not be on screen before the action, or
 * there would be nothing to time.
 *
 * @param page - The open page.
 * @param name - What is timed, for the error when it cannot be.
 * @param action - Sends the input.
 * @param goal - `selector` names the rows or cards. `rows` lists what the
 *   ones at each index must show. `editorDigits` is the number the first
 *   row's cell editor must hold.
 * @returns The time in milliseconds, and when the input arrived.
 */
async function timeAction(page, name, action, goal) {
  const watch = await page.evaluateHandle(watchResultInPage, {
    ...goal,
    editorPart: part("edit-cell-editor"),
    events: INPUT_EVENTS,
    timeout: TIMEOUT,
  });
  try {
    await action();
    const result = await watch.evaluate((state) => state.done);
    if (result.error) throw new Error(result.error);
    return result;
  } catch (error) {
    throw new Error(`Could not time "${name}" on ${page.url()}`, {
      cause: error,
    });
  } finally {
    await watch.dispose();
  }
}

/** An option of an open "Sort by" list, as a kit draws it. */
function sortOption(page, name) {
  const option = page
    .getByRole("option", { name, exact: true })
    .filter({ visible: true });
  // A kit may keep its listbox roles on hidden twins of the items it draws.
  const drawn = page
    .getByText(name, { exact: true })
    .filter({ visible: true })
    .and(page.locator(`:not(${part("cards")} *)`));
  return option.or(drawn).last();
}

/**
 * Sort by Budget. A desktop table sorts from a button in its header, or from
 * the header itself. A phone's cards sort from a "Sort by" control, which a
 * kit draws as the browser's `select` or as a listbox of its own.
 */
async function sortByBudget(page, layout) {
  if (layout !== "mobile") {
    const button = page.getByRole("button", { name: "Sort by: Budget" });
    const header = page.locator(part("header-cell")).filter({
      hasText: "Budget",
    });
    await ((await button.count()) > 0 ? button : header).first().click();
    return;
  }
  const named = page.locator(part("sort-select"));
  const control = (
    (await named.count()) > 0
      ? named
      : page.getByRole("combobox", { name: "Sort by", exact: true })
  ).first();
  const native = await control.evaluate((node) => node.tagName === "SELECT");
  if (native) {
    await control.selectOption({ label: "Budget" });
    return;
  }
  // A kit may lay its placeholder over the control, where a person taps too.
  await control.click({ force: true });
  await sortOption(page, "Budget").click();
}

/** The scale page's button that gives the first row a new budget. */
function updateButton(page) {
  return page.getByRole("button", { name: SCALE_UPDATE_LABEL, exact: true });
}

/**
 * A case that times updates needs the page's update button. A page without
 * one would record no update at all, so say which page that is.
 */
async function requireControls(page, scenario) {
  const visible = await updateButton(page)
    .waitFor({ state: "visible", timeout: TIMEOUT })
    .then(
      () => true,
      () => false
    );
  assert(
    visible,
    `${page.url()} shows no "${SCALE_UPDATE_LABEL}" button, so ` +
      `${label(scenario)} cannot time an update`
  );
}

async function updateAndSort(page, selector, layout, data, first) {
  const next = data
    .slice(1)
    .reduce((lowest, row) => (row.budget < lowest.budget ? row : lowest));
  return {
    update: await timeAction(page, "update", () => updateButton(page).click(), {
      selector,
      rows: [shows(0, first)],
    }),
    sort: await timeAction(page, "sort", () => sortByBudget(page, layout), {
      selector,
      rows: [shows(0, first), shows(1, next)],
    }),
  };
}

async function interactions(page, selector, scenario, data) {
  const { layout } = scenario;
  const items = page.locator(selector);
  await requireControls(page, scenario);
  const results = {};
  const time = async (name, action, goal) => {
    results[name] = await timeAction(page, name, action, {
      selector,
      ...goal,
    });
  };
  const next = page.getByRole("button", { name: "Next page", exact: true });
  if (await next.isVisible().catch(() => false)) {
    await time("page", () => next.click(), {
      rows: [shows(0, data[PAGE_SIZE])],
    });
    await page
      .getByRole("button", { name: "Previous page", exact: true })
      .click();
    await confirmFirstRow(items, data[0]);
  }

  const first = { ...data[0], budget: SCALE_UPDATED_BUDGET };
  Object.assign(
    results,
    await updateAndSort(page, selector, layout, data, first)
  );
  const search = data.find((person) => person.name !== first.name).name;
  const firstMatch = data
    .filter((person) => person.name.includes(search))
    .toSorted((a, b) => a.budget - b.budget)[0];
  const searchbox = page.getByRole("searchbox", {
    name: "Search",
    exact: true,
  });
  await time("search", () => searchbox.fill(search), {
    rows: [shows(0, firstMatch)],
  });
  await searchbox.fill("");
  await confirmFirstRow(items, first);

  const cell = items.first().locator(part("edit-cell-activate"));
  const editor = items.first().locator(part("edit-cell-editor"));
  const open = { editorDigits: String(first.budget) };
  await time(
    "firstFeature",
    async () => {
      await page
        .getByRole("button", { name: SCALE_EDITING_LABEL, exact: true })
        .click();
      await cell.dblclick();
    },
    open
  );
  const firstUseResources = await markPhase(page, results.firstFeature.started);
  await editor.press("Escape");
  await expect(editor).toHaveCount(0, { timeout: TIMEOUT });
  await time("warmFeature", () => cell.dblclick(), open);
  return {
    ms: Object.fromEntries(
      Object.entries(results).map(([name, result]) => [name, result.ms])
    ),
    firstUseResources,
  };
}

/**
 * What scrolls the rows or cards: the nearest box around the first one that
 * overflows on the axis the case scrolls, or the page when no box does. A
 * kit names and nests its scroller its own way, so it is found by what it
 * does.
 *
 * @param page - The open page.
 * @param selector - The row or card part.
 * @param scenario - The case; a wide one scrolls sideways.
 * @returns The element to scroll, and whether it is a box rather than the page.
 */
async function scrollTarget(page, selector, scenario) {
  await page.locator(selector).first().waitFor({ state: "attached" });
  // The row is read in the page, in the same task as the walk: a windowed
  // list replaces its rows, and a row replaced in between has no ancestors.
  const found = await page.evaluateHandle(
    ({ selector, horizontal }) => {
      // A box the reader scrolls comes first; a kit that draws its own
      // scrollbar clips its box instead and moves it from script.
      let clipped = null;
      for (
        let node = document.querySelector(selector)?.parentElement;
        node && node !== document.documentElement;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);
        const overflow = horizontal ? style.overflowX : style.overflowY;
        const room = horizontal
          ? node.scrollWidth - node.clientWidth
          : node.scrollHeight - node.clientHeight;
        if (room > 1 && (overflow === "auto" || overflow === "scroll")) {
          return node;
        }
        if (room > 1 && overflow === "hidden") clipped ??= node;
      }
      return clipped;
    },
    { selector, horizontal: scenario.cols === WIDE_COLS }
  );
  const box = found.asElement();
  if (box) return { root: box, bounded: true };
  const whole = await page.evaluateHandle(() => document.documentElement);
  return { root: whole.asElement(), bounded: false };
}

async function scroll(page, cdp, selector, scenario, data) {
  const { root, bounded } = await scrollTarget(page, selector, scenario);
  const horizontal = scenario.cols === WIDE_COLS;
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
              // The scroll may stop with the point in the gap of two cards.
              const row = [0, 8, 16, 24]
                .map((below) =>
                  document
                    .elementFromPoint(point.x, point.y + below)
                    ?.closest(rowSelector)
                )
                .find(Boolean);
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

async function resetScroll(page, selector, scenario, first) {
  const items = page.locator(selector);
  const { root } = await scrollTarget(page, selector, scenario);
  await root.evaluate((node) => node.scrollTo(0, 0));
  await page.evaluate(() => window.scrollTo(0, 0));
  await confirmFirstRow(items, first);
}

async function windowInteractions(page, cdp, items, selector, scenario, data) {
  const immediate = await scroll(page, cdp, selector, scenario, data);
  await resetScroll(page, selector, scenario, data[0]);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  const settled = await scroll(page, cdp, selector, scenario, data);
  await resetScroll(page, selector, scenario, data[0]);
  if (scenario.benchControls) await requireControls(page, scenario);
  const actions = scenario.benchControls
    ? await updateAndSort(page, selector, scenario.layout, data, {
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

/**
 * Collect what went wrong in a page, so a failed case says why: an error the
 * page threw, an error it logged, a request that failed or was refused.
 *
 * @param page - The page to listen to.
 * @param problems - The list each problem is added to, in the order seen.
 * @returns A call that says how the page stands: the requests still open, how
 *   far the document came and the start of its text.
 */
function watchPage(page, problems) {
  const open = new Set();
  page.on("request", (request) => open.add(request));
  page.on("requestfinished", (request) => open.delete(request));
  page.on("requestfailed", (request) => open.delete(request));
  page.on("pageerror", (error) => {
    problems.push(`page error: ${error.stack ?? error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      problems.push(`console error: ${message.text()}`);
    }
  });
  page.on("requestfailed", (request) => {
    problems.push(
      `request failed: ${request.url()} (${request.failure()?.errorText})`
    );
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      problems.push(`response ${response.status()}: ${response.url()}`);
    }
  });
  return async () => {
    const seen = await page.evaluate(() => ({
      state: document.readyState,
      scrollY,
      text: (document.querySelector(".mx-demo") ?? document.body).innerText
        .replaceAll(/\s+/g, " ")
        .slice(0, 240),
    }));
    return [
      `open requests: ${[...open].map((request) => request.url()).join(", ") || "none"}`,
      `document ${seen.state}, scrolled to ${String(seen.scrollY)}`,
      `on the page: ${seen.text || "nothing"}`,
    ];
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
    // The bench's own server signs its certificate itself.
    ignoreHTTPSErrors: true,
  });
  const problems = [];
  let standing = async () => [];
  try {
    const page = await context.newPage();
    standing = watchPage(page, problems);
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
      ? await interactions(page, selector, scenario, data)
      : await windowInteractions(page, cdp, items, selector, scenario, data);
    return {
      protocol: await page.evaluate(
        () => performance.getEntriesByType("navigation")[0]?.nextHopProtocol
      ),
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
  } catch (error) {
    const stood = await standing().catch((reason) => [
      `the page did not answer: ${reason.message}`,
    ]);
    throw new Error(
      [
        `${label(scenario)} failed at ${rate}x CPU on ${origin}`,
        ...stood,
        ...problems,
      ].join("\n  "),
      { cause: error }
    );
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

function selectedScenarios(only, matrix) {
  let scenarios = SCENARIOS;
  if (matrix) scenarios = matrixScenarios(matrix);
  else if (only) {
    scenarios = [...SCENARIOS, ...WINDOW_SCENARIOS, ...AUTOMATIC_SCENARIOS];
  }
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
      protocol: arm[0].protocol,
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
  kit = null,
  profile,
  matrix,
}) {
  const chosen = selectedScenarios(only, matrix);
  assert(chosen.length, `No table runtime cases match "${only}"`);
  const profiles = Object.entries(CPU_PROFILES).filter(
    ([name]) => profile === undefined || name === profile
  );
  assert(
    profiles.length,
    `--profile needs one of: ${Object.keys(CPU_PROFILES).join(", ")}`
  );
  const origins = against ? [against, current] : [current];
  const results = [];
  const browser = await chromium.launch({ args: [LOCAL_ONLY] });
  try {
    for (const group of scenarioGroups(chosen)) {
      const data = makeBigList(group[0].rows);
      for (const [profile, rate] of profiles) {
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
        page: route,
        kit,
      },
      results,
    };
  } finally {
    await browser.close();
  }
}

/** A median, or a dash where the case did not measure it. */
function shown(metric) {
  return metric ? String(Math.round(metric.median)) : "—";
}

/**
 * One line per case, profile and arm, for a reader at the terminal: medians
 * in milliseconds, memory in megabytes.
 *
 * @param {Awaited<ReturnType<typeof measureTableRuntime>>} result A finished run.
 * @returns {string[]} The lines.
 */
export function summaryLines({ results }) {
  return results.flatMap((record) =>
    record.arms.map(({ origin, protocol, summary }) => {
      const actions = Object.entries(summary.interactions ?? {})
        .map(([name, metric]) => `${name} ${shown(metric)}`)
        .join(" · ");
      return (
        `${record.case} · ${record.profile} · ${origin} (${protocol}): ` +
        `first rows ${shown(summary.firstRowsMs)} ms · ` +
        `scroll p95 ${shown(summary.scroll?.frameP95Ms)} ms · ` +
        `heap ${shown(summary.heapMB)} MB · ` +
        (actions ? `${actions} ms` : "no update timed")
      );
    })
  );
}
