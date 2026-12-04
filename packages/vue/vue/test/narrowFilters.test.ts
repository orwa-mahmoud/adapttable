import { FILTER_ENGINE_IMPL } from "@adapttable/core/binding";
import { describe, expect, it } from "vitest";

import { filters } from "../src/filters";

describe("filters engine", () => {
  it("uses the complete engine unless the caller passes one", () => {
    expect(filters([]).apply?.({})).toMatchObject({
      filterEngine: FILTER_ENGINE_IMPL,
    });
    const narrow = filters([], {}, [{ specs: [] }]).apply?.({});
    expect(narrow).toMatchObject({ filterEngine: expect.any(Object) });
    expect(narrow?.filterEngine).not.toBe(FILTER_ENGINE_IMPL);
  });
});
