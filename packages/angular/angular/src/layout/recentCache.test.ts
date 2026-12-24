/** What a cache of drawn rows keeps while a live feed changes the rows. */
import { expect, it } from "vitest";

import { recentProps } from "./recentCache";

interface RowProps {
  readonly rowCount: number;
  readonly label: string;
}

it("hands a row the same props until one of them changes", () => {
  const cache = new Map<string, RowProps>();
  const draw = (label: string) =>
    recentProps(cache, "1", { rowCount: 5, label });
  const first = draw("Move");
  expect(draw("Move")).toBe(first);
  expect(draw("Verschieben")).toEqual({ rowCount: 5, label: "Verschieben" });
});

it("keeps the rows of the latest draws, whatever a feed brings", () => {
  const cache = new Map<string, RowProps>();
  const drawn = (first: number) =>
    Array.from({ length: 10 }, (_, index) =>
      recentProps(cache, String(first + index), { rowCount: 10, label: "Move" })
    );
  for (let first = 0; first < 20_000; first += 10) {
    const rows = drawn(first);
    // Checking the same view again hands back the same objects.
    expect(drawn(first).every((item, at) => item === rows[at])).toBe(true);
  }
  // Twice the source's rows, and the room nested rows are given.
  expect(cache.size).toBe(10_020);
});
