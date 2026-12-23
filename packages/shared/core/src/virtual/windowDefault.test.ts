import { describe, expect, it } from "vitest";

import {
  explicitWindowChoice,
  WINDOW_ROW_THRESHOLDS,
  windowByDefault,
  type WindowThresholds,
} from "./windowDefault";

const measured: WindowThresholds = {
  react: { desktop: 500, mobile: 250 },
  vue: { desktop: 250 },
  angular: { mobile: 1000 },
};

describe("windowByDefault", () => {
  it("windows at the measured count and stays direct below it", () => {
    expect(
      windowByDefault(
        { binding: "react", layout: "desktop", rowCount: 500 },
        measured
      )
    ).toBe(true);
    expect(
      windowByDefault(
        { binding: "react", layout: "desktop", rowCount: 499 },
        measured
      )
    ).toBe(false);
  });

  it.each([
    ["react", "desktop", 500],
    ["react", "mobile", 100],
    ["vue", "desktop", 1000],
    ["angular", "desktop", 1000],
    ["angular", "mobile", 500],
  ] as const)(
    "windows a flat, unpaged %s %s list from %i rows",
    (binding, layout, from) => {
      const list = { binding, layout };
      expect(windowByDefault({ ...list, rowCount: from - 1 })).toBe(false);
      expect(windowByDefault({ ...list, rowCount: from })).toBe(true);
    }
  );

  it("draws every card of a Vue phone list unless the host asks", () => {
    const list = { binding: "vue", layout: "mobile", rowCount: 5000 } as const;
    expect(windowByDefault(list)).toBe(false);
    expect(windowByDefault({ ...list, explicit: true })).toBe(true);
  });

  it("stays direct for a layout that was never measured", () => {
    expect(
      windowByDefault(
        { binding: "vue", layout: "mobile", rowCount: 5000 },
        measured
      )
    ).toBe(false);
    expect(
      windowByDefault(
        { binding: "angular", layout: "desktop", rowCount: 5000 },
        measured
      )
    ).toBe(false);
  });

  it("lets the host's choice win, including on a paged body", () => {
    expect(
      windowByDefault(
        {
          binding: "react",
          layout: "desktop",
          rowCount: 10,
          explicit: true,
          paged: true,
        },
        measured
      )
    ).toBe(true);
    expect(
      windowByDefault(
        {
          binding: "react",
          layout: "desktop",
          rowCount: 5000,
          explicit: false,
        },
        measured
      )
    ).toBe(false);
  });

  it("stays direct for a grouping, a tree, or a page the source owns", () => {
    const flat = {
      binding: "vue" as const,
      layout: "desktop" as const,
      rowCount: 1000,
    };
    expect(windowByDefault({ ...flat, grouped: true })).toBe(false);
    expect(windowByDefault({ ...flat, tree: true })).toBe(false);
    expect(windowByDefault({ ...flat, fullDataset: false })).toBe(false);
    expect(windowByDefault({ ...flat, fullDataset: true })).toBe(true);
    expect(windowByDefault({ ...flat, grouped: true, explicit: true })).toBe(
      true
    );
  });

  it("keeps a paged body direct when the host did not choose", () => {
    expect(
      windowByDefault(
        {
          binding: "react",
          layout: "desktop",
          rowCount: 5000,
          paged: true,
        },
        measured
      )
    ).toBe(false);
  });
});

describe("explicitWindowChoice", () => {
  const on = { id: "virtualize", apply: () => ({ virtualize: true }) };
  const off = { id: "virtualize", apply: () => ({ virtualize: false }) };

  it("reads the prop before a composed feature", () => {
    expect(explicitWindowChoice(false, [on])).toBe(false);
    expect(explicitWindowChoice(true, undefined)).toBe(true);
  });

  it("reads the composed feature when the prop is absent", () => {
    expect(explicitWindowChoice(undefined, [off])).toBe(false);
    expect(explicitWindowChoice(undefined, [on])).toBe(true);
    expect(
      explicitWindowChoice(undefined, [{ id: "filters" }])
    ).toBeUndefined();
  });
});
