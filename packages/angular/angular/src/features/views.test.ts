import {
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
} from "@adapttable/angular";
import { VIEW_MODE_LABELS, VIEWS_FEATURE } from "@adapttable/core/binding";
import type { TemplateRef } from "@angular/core";
import { describe, expect, it } from "vitest";

import { views } from "./views";

const render = {} as TemplateRef<{ $implicit: never }>;

describe("views()", () => {
  it("refuses a built-in key, a duplicate and an unknown default at the call", () => {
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

  it("carries the core id and strings and files its code with the shell", () => {
    const feature = views();
    expect(feature.id).toBe(VIEWS_FEATURE.id);
    expect(feature.labels).toBe(VIEW_MODE_LABELS);
    expect(
      featureImplementation([feature], FEATURE_IMPLEMENTATIONS.views)
    ).toBeDefined();
  });
});
