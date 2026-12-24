/** What a cache of drawn rows keeps while a live feed changes the rows. */
import { expect, it } from "vitest";

import { keepRecent, readRecent } from "./recentCache";

it("keeps the rows of the latest draws, whatever a feed brings", () => {
  const cache = new Map<string, object>();
  const drawn = (ids: readonly number[]) =>
    ids.map((id) => {
      const key = String(id);
      const known = readRecent(cache, key);
      if (known) return known;
      const made = {};
      keepRecent(cache, key, made, 20);
      return made;
    });
  const window = (first: number) =>
    Array.from({ length: 10 }, (_, index) => first + index);
  for (let first = 0; first < 1000; first++) {
    const rows = drawn(window(first));
    // Checking the same view again hands back the same objects.
    expect(drawn(window(first))).toEqual(rows);
    expect(drawn(window(first)).every((item, at) => item === rows[at])).toBe(
      true
    );
  }
  expect(cache.size).toBe(20);
});
