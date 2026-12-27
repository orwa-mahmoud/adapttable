import { describe, expect, it } from "vitest";

import { joinListParam, splitListParam } from "./listParam";

describe("a list in one URL parameter", () => {
  it("gives back the entries it was written from, commas included", () => {
    const entries = ["Core", "Design, Web", "50% off", "\u00c9lan"];
    expect(splitListParam(joinListParam(entries))).toEqual(entries);
  });

  it("reads an absent or empty parameter as no entries", () => {
    expect(splitListParam(new URLSearchParams("").get("team"))).toEqual([]);
    expect(splitListParam(undefined)).toEqual([]);
    expect(splitListParam("")).toEqual([]);
    expect(splitListParam(" , ,")).toEqual([]);
  });

  it("keeps an entry that is not valid percent-encoding as it arrived", () => {
    expect(splitListParam("50%,Core")).toEqual(["50%", "Core"]);
  });
});
