import { FILTER_ENGINE_IMPL } from "@adapttable/core/binding";
import { describe, expect, it } from "vitest";

import { filters } from "../src/filters";

describe("filters engine", () => {
  it("keeps the complete built-in registry", () => {
    expect(filters([]).apply?.({})).toMatchObject({
      filterEngine: FILTER_ENGINE_IMPL,
    });
    expect(filters([], {}).apply?.({})?.filterEngine).toBe(FILTER_ENGINE_IMPL);
  });
});
