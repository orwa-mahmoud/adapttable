import { VIEW_MODE_LABELS, VIEWS_FEATURE } from "@adapttable/core/binding";
import { describe, expect, it } from "vitest";

import { views } from "./views";

describe("views()", () => {
  it("refuses a built-in key, a duplicate and an unknown default at the call", () => {
    const render = () => null;
    expect(() =>
      views({ modes: [{ key: "cards", label: "Cards", render }] })
    ).toThrow('views: mode key "cards" is built in; choose another key');
    expect(() =>
      views({
        modes: [
          { key: "list", label: "List", render },
          { key: "list", label: "List", render },
        ],
      })
    ).toThrow('views: mode key "list" is declared twice');
    expect(() => views({ defaultMode: "nope" })).toThrow(
      'views: defaultMode "nope" is not a declared mode'
    );
  });
});

describe("the views feature", () => {
  it("carries the core contract, a provider and its two renders", () => {
    const feature = views();
    expect(feature.id).toBe(VIEWS_FEATURE.id);
    expect(feature.labels).toBe(VIEW_MODE_LABELS);
    expect(feature).toMatchObject({ urlKeys: ["view", "active"] });
    expect(feature.provider).toBeDefined();
    expect(feature.renders?.map((render) => render.slot.id)).toEqual([
      "views-live",
      "view-body",
    ]);
  });
});
