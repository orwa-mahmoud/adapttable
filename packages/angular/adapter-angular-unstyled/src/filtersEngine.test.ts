import { rangeFilterSpecs, textFilterSpecs } from "@adapttable/angular/adapter";
import { describe, expect, it } from "vitest";

import { filters, filtersDeclared, filtersWith } from "../filters";
import { textFilterWidget } from "../src/components/autoFilterForm";

/** The filter engine a feature carries. */
function engineOf(feature: ReturnType<typeof filters>): unknown {
  const engine = Object.entries(feature.implementations ?? {}).find(([id]) =>
    id.endsWith("filter-engine")
  );
  expect(engine).toBeDefined();
  return engine?.[1];
}

describe("unstyled filters engine", () => {
  it("keeps the complete engine for a text widget and for a widget with specs", () => {
    const complete = filters();
    const drawn = filtersWith([textFilterWidget])();
    const specified = filtersWith([{ ...textFilterWidget, specs: [] }])();
    expect(engineOf(drawn)).toBe(engineOf(complete));
    expect(engineOf(specified)).toBe(engineOf(complete));
  });

  it("builds a separate engine from the declared specs", () => {
    const complete = filters();
    const declared = filtersDeclared([textFilterWidget], textFilterSpecs())();
    expect(engineOf(declared)).not.toBe(engineOf(complete));
    expect(() =>
      filtersDeclared([textFilterWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });
});
