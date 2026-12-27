import type { DataTable } from "@adapttable/angular";
import type { ChromeBodyRegion } from "@adapttable/core/binding";
import { signal } from "@angular/core";
import { describe, expect, it } from "vitest";

import { keptHeader } from "./keptHeader";

interface Step {
  readonly body: ChromeBodyRegion;
  readonly filtered?: boolean;
  readonly failed?: boolean;
}

const ROWS: Step = { body: "desktop" };
const LOADING: Step = { body: "skeleton" };
const EMPTY: Step = { body: "empty" };
const filtered = (step: Step): Step => ({ ...step, filtered: true });

/** Whether the header stands over no rows at each step of one table's life. */
function steps(...states: readonly Step[]): boolean[] {
  const now = signal(states[0]!);
  const table = {
    bodyRegion: () => now().body,
    emptyVariant: () => (now().filtered ? "noResults" : "noData"),
    isMobile: () => now().body === "mobile",
    errorState: () => (now().failed ? {} : undefined),
    // Each answer is a list of its own.
    source: () => ({ rows: [now()] }),
  } as unknown as DataTable<unknown>;
  const kept = keptHeader(table);
  return states.map((state) => {
    now.set(state);
    return kept();
  });
}

describe("keptHeader", () => {
  it("keeps the header through every request of a filter being typed", () => {
    expect(
      steps(
        LOADING,
        ROWS,
        filtered(LOADING),
        filtered(EMPTY),
        filtered(LOADING),
        filtered(ROWS)
      )
    ).toEqual([false, false, true, true, true, false]);
  });

  it("keeps it when the field is cleared, before and after the answer", () => {
    expect(steps(filtered(ROWS), LOADING, EMPTY)).toEqual([false, true, true]);
    expect(steps(filtered(EMPTY), EMPTY)).toEqual([true, true]);
  });

  it("leaves a first load its skeleton, whatever the link filters by", () => {
    expect(steps(filtered(LOADING))).toEqual([false]);
    // A host whose loading starts a moment after the table is drawn.
    expect(steps(filtered(EMPTY), filtered(LOADING))).toEqual([true, false]);
  });

  it("leaves a reload without a filter its skeleton", () => {
    expect(steps(ROWS, LOADING)).toEqual([false, false]);
    expect(steps(ROWS, EMPTY)).toEqual([false, false]);
  });

  it("keeps nothing on cards or after a failure", () => {
    expect(steps(filtered({ body: "mobile" }), filtered(LOADING))).toEqual([
      false,
      false,
    ]);
    expect(
      steps(filtered({ body: "desktop", failed: true }), filtered(LOADING))
    ).toEqual([false, false]);
  });
});
