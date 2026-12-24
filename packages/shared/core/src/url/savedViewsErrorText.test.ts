import { describe, expect, it } from "vitest";

import { defaultLabels } from "../labels";
import { savedViewsErrorText } from "./savedViewsErrorText";

describe("savedViewsErrorText", () => {
  it("says nothing while the views carry no error", () => {
    expect(savedViewsErrorText(undefined, defaultLabels)).toBeUndefined();
  });

  it("says the table's own words, never the reason's", () => {
    const reason = new Error("HTTP 507 at /api/views");
    expect(savedViewsErrorText(reason, { savedViewsError: "Nicht" })).toBe(
      "Nicht"
    );
    expect(savedViewsErrorText(reason, {})).toBe(defaultLabels.savedViewsError);
    // A store may refuse with any value at all, an empty one included.
    expect(savedViewsErrorText("", {})).toBe(defaultLabels.savedViewsError);
  });
});
