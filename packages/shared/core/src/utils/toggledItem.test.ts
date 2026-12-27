import { describe, expect, it } from "vitest";

import { toggledItem } from "./toggledItem";

describe("toggledItem", () => {
  it("adds a missing item at the end and removes a held one", () => {
    const held = ["b", "a"];
    expect(toggledItem(held, "c")).toEqual(["b", "a", "c"]);
    expect(toggledItem(held, "b")).toEqual(["a"]);
    expect(held).toEqual(["b", "a"]);
  });
});
