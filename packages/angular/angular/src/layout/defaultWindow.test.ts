import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WINDOW_FROM, windowLongTables } from "../../test/defaultWindow";
import {
  createdInBrowser,
  observeAwaitedPrint,
  wantsDefaultWindow,
  type WindowFacts,
} from "./defaultWindow";

const LONG_FLAT: WindowFacts = {
  rowCount: WINDOW_FROM,
  mobile: false,
  grouped: false,
  tree: false,
  fullDataset: true,
  paged: false,
};

describe("which table windows by itself", () => {
  let measured: () => void;

  beforeEach(() => {
    measured = windowLongTables();
  });

  afterEach(() => {
    measured();
  });

  it("windows a flat list from the row count of its layout", () => {
    expect(wantsDefaultWindow(LONG_FLAT)).toBe(true);
    expect(wantsDefaultWindow({ ...LONG_FLAT, mobile: true })).toBe(true);
    expect(
      wantsDefaultWindow({ ...LONG_FLAT, rowCount: WINDOW_FROM - 1 })
    ).toBe(false);
  });

  it("leaves a paged, grouped, tree or partly loaded table direct", () => {
    expect(wantsDefaultWindow({ ...LONG_FLAT, paged: true })).toBe(false);
    expect(wantsDefaultWindow({ ...LONG_FLAT, grouped: true })).toBe(false);
    expect(wantsDefaultWindow({ ...LONG_FLAT, tree: true })).toBe(false);
    expect(wantsDefaultWindow({ ...LONG_FLAT, fullDataset: false })).toBe(
      false
    );
  });
});

describe("a table created in the browser", () => {
  it("is one whose element is still empty on a browser platform", () => {
    const empty = document.createElement("adapt-data-table");
    expect(createdInBrowser(true, empty)).toBe(true);
    expect(createdInBrowser(false, empty)).toBe(false);
  });

  it("is not one whose element already holds the server's markup", () => {
    const adopted = document.createElement("adapt-data-table");
    adopted.innerHTML = "<table><tbody><tr><td>1</td></tr></tbody></table>";
    expect(createdInBrowser(true, adopted)).toBe(false);
  });
});

describe("a print while the window's code is on the way", () => {
  it("switches to the print layout and back, once for each print", () => {
    const setPrinting = vi.fn();
    const stop = observeAwaitedPrint(globalThis.window, setPrinting);
    globalThis.dispatchEvent(new Event("beforeprint"));
    globalThis.dispatchEvent(new Event("beforeprint"));
    expect(setPrinting.mock.calls).toEqual([[true]]);
    globalThis.dispatchEvent(new Event("afterprint"));
    globalThis.dispatchEvent(new Event("afterprint"));
    expect(setPrinting.mock.calls).toEqual([[true], [false]]);
    stop();
    globalThis.dispatchEvent(new Event("beforeprint"));
    expect(setPrinting).toHaveBeenCalledTimes(2);
  });

  it("ends a print it began when it stops listening", () => {
    const setPrinting = vi.fn();
    const stop = observeAwaitedPrint(globalThis.window, setPrinting);
    globalThis.dispatchEvent(new Event("beforeprint"));
    stop();
    expect(setPrinting.mock.calls).toEqual([[true], [false]]);
  });
});
