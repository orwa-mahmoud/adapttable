import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useHeaderStays } from "./useHeaderStays";

type Input = Parameters<typeof useHeaderStays>[0];

const ROWS: Input = {
  body: "desktop",
  emptyVariant: "noData",
  headerFilters: true,
  isMobile: false,
  failed: false,
};
const LOADING: Input = { ...ROWS, body: "skeleton" };
const EMPTY: Input = { ...ROWS, body: "empty" };
const filtered = (input: Input): Input => ({
  ...input,
  emptyVariant: "noResults",
});

/** Whether the header stays at each step of one table's life. */
function steps(...inputs: readonly Input[]): boolean[] {
  const [first, ...rest] = inputs;
  const { result, rerender } = renderHook(useHeaderStays, {
    initialProps: first!,
    reactStrictMode: true,
  });
  return [
    result.current,
    ...rest.map((input) => {
      rerender(input);
      return result.current;
    }),
  ];
}

describe("useHeaderStays", () => {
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
    expect(steps(filtered(ROWS), LOADING, LOADING, EMPTY)).toEqual([
      false,
      true,
      true,
      true,
    ]);
    expect(steps(filtered(EMPTY), EMPTY)).toEqual([true, true]);
  });

  it("leaves a first load its skeleton, whatever the address filters by", () => {
    expect(steps(filtered(LOADING), filtered(LOADING))).toEqual([false, false]);
    // A host whose loading starts a moment after the table is drawn.
    expect(steps(filtered(EMPTY), filtered(LOADING))).toEqual([true, false]);
  });

  it("leaves a reload without a filter its skeleton", () => {
    expect(steps(ROWS, LOADING)).toEqual([false, false]);
    expect(steps(ROWS, EMPTY)).toEqual([false, false]);
  });

  it("keeps nothing without header filters, on cards or after a failure", () => {
    const plain = { ...filtered(ROWS), headerFilters: false };
    expect(steps(plain, { ...plain, body: "skeleton" })).toEqual([
      false,
      false,
    ]);
    const cards: Input = { ...filtered(ROWS), body: "mobile", isMobile: true };
    expect(steps(cards, { ...cards, body: "skeleton" })).toEqual([
      false,
      false,
    ]);
    expect(
      steps({ ...filtered(ROWS), failed: true }, filtered(LOADING))
    ).toEqual([false, false]);
  });
});
