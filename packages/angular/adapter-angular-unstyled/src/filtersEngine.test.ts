import { rangeFilterSpecs, textFilterSpecs } from "@adapttable/angular/adapter";
import { describe, expect, it } from "vitest";

import { filters, filtersDeclared, filtersWith } from "../filters";
import { textFilterWidget } from "../src/components/autoFilterForm";

describe("unstyled filters engine", () => {
  it("keeps the complete engine for a text widget and for a widget with specs", () => {
    const complete = filters();
    const drawn = filtersWith([textFilterWidget])();
    const specified = filtersWith([{ ...textFilterWidget, specs: [] }])();
    expect(drawn.implementations?.["filter-engine"]).toBe(
      complete.implementations?.["filter-engine"]
    );
    expect(specified.implementations?.["filter-engine"]).toBe(
      complete.implementations?.["filter-engine"]
    );
  });

  it("builds a separate engine from the declared specs", () => {
    const complete = filters();
    const declared = filtersDeclared([textFilterWidget], textFilterSpecs())();
    expect(declared.implementations?.["filter-engine"]).not.toBe(
      complete.implementations?.["filter-engine"]
    );
    expect(() =>
      filtersDeclared([textFilterWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });
});
