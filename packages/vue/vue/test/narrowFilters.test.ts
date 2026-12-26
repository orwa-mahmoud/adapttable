import { FILTER_RULES } from "@adapttable/core/binding";
import { describe, expect, it } from "vitest";

import { filters } from "../src/filters";

describe("filters engine", () => {
  it("keeps the complete built-in registry", () => {
    expect(filters([]).apply?.({})).toMatchObject({
      filterEngine: FILTER_RULES,
    });
    expect(filters([], {}).apply?.({})?.filterEngine).toBe(FILTER_RULES);
  });
});
