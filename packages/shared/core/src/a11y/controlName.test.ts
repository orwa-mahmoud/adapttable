import { describe, expect, it } from "vitest";

import { controlName, editFieldName } from "./controlName";

describe("controlName", () => {
  it("says what the control acts on", () => {
    expect(controlName("Delete view", "Overdue")).toBe("Delete view: Overdue");
  });

  it.each([undefined, "", "  "])("is the action alone for %j", (name) => {
    expect(controlName("Delete view", name)).toBe("Delete view");
  });
});

describe("editFieldName", () => {
  it("names the column as its header does, in the table's words", () => {
    expect(editFieldName({ key: "price", header: "Price" }, {})).toBe(
      "Edit cell: Price"
    );
    expect(
      editFieldName(
        { key: "price", mobileLabel: "Prix" },
        { editCell: "Modifier" }
      )
    ).toBe("Modifier: Prix");
    expect(editFieldName({ key: "price" }, {})).toBe("Edit cell: price");
  });
});
