import { describe, expect, it } from "vitest";

import { createFillsKeeper } from "./keptFills";

const drawA = () => "a";
const drawB = () => "b";
const map = (...fills: [string, () => string][]) =>
  new Map(fills.map(([slot, render]) => [slot, [{ id: slot, render }]]));

describe("createFillsKeeper", () => {
  it("keeps the first map while every slot draws the same thing", () => {
    const keep = createFillsKeeper<string>();
    const first = keep(map(["cell", drawA], ["bar", drawB]));
    expect(keep(map(["cell", drawA], ["bar", drawB]))).toBe(first);
  });

  it("takes the next map when a slot draws something else, joins or leaves", () => {
    const keep = createFillsKeeper<string>();
    for (const next of [
      map(["cell", drawA]),
      map(["cell", drawB]),
      map(["cell", drawB], ["bar", drawA]),
      map(["bar", drawA]),
      map(),
    ]) {
      expect(keep(next)).toBe(next);
    }
  });
});
