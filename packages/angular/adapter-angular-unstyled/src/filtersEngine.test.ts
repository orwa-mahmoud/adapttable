import { describe, expect, it } from "vitest";

import { filters, filtersWith } from "../filters";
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
});
