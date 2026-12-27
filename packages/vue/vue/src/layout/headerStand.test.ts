import { describe, expect, it } from "vitest";

import {
  type HeaderStand,
  type HeaderStandInput,
  nextHeaderStand,
} from "./headerStand";

const ROWS: HeaderStandInput = {
  body: "desktop",
  emptyVariant: "noData",
  headerFilters: true,
  isMobile: false,
  waiting: false,
  failed: false,
};
const LOADING = { body: "skeleton", waiting: true } as const;
const NO_MATCH = { body: "empty", emptyVariant: "noResults" } as const;

/** Draws one input after another and tells when the header stood alone. */
function alone(...steps: readonly Partial<HeaderStandInput>[]): boolean[] {
  let stand: HeaderStand | undefined;
  return steps.map((step) => {
    stand = nextHeaderStand(stand, { ...ROWS, ...step });
    return stand.alone;
  });
}

describe("a header that outlives its rows", () => {
  it("stays through the request that follows a filter without a match", () => {
    expect(
      alone({}, NO_MATCH, { ...LOADING, emptyVariant: "noResults" }, NO_MATCH)
    ).toEqual([false, true, true, true]);
  });

  it("stays when a source drops its rows as the reader types", () => {
    expect(alone({}, { ...LOADING, emptyVariant: "noResults" })).toEqual([
      false,
      true,
    ]);
  });

  it("stays while the rows of a removed filter are still away", () => {
    expect(
      alone(
        {},
        NO_MATCH,
        { body: "empty" },
        { body: "empty", waiting: true },
        {}
      )
    ).toEqual([false, true, true, true, false]);
    expect(alone({ emptyVariant: "noResults" }, LOADING)).toEqual([
      false,
      true,
    ]);
  });

  it("leaves the first load to the skeleton, with a filter in the address too", () => {
    const first = { ...LOADING, emptyVariant: "noResults" } as const;
    expect(alone(first, first)).toEqual([false, false]);
    // The table is drawn once before the first request goes out.
    expect(alone(NO_MATCH, first, NO_MATCH, first)).toEqual([
      true,
      false,
      true,
      true,
    ]);
  });

  it("leaves a load without a filter to the skeleton", () => {
    expect(alone({}, LOADING)).toEqual([false, false]);
  });

  it.each([
    ["on cards", { isMobile: true }],
    ["without header filters", { headerFilters: false }],
    ["when loading failed", { failed: true }],
  ])("does not stand alone %s", (_where, withheld) => {
    expect(alone({}, { ...NO_MATCH, ...withheld })).toEqual([false, false]);
  });
});
