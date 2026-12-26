import { createMemoryAdapter } from "@adapttable/core";
import {
  savedViewConformanceTests,
  type SavedViewDriver,
} from "@adapttable/core/conformance";
import { createEnvironmentInjector, EnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { injectGroupCollapseUrlState } from "./groupCollapseUrlState";
import { injectSavedViews } from "./savedViews";
import { injectTableUrlState } from "./tableUrlState";

const driver: SavedViewDriver = {
  name: "angular",
  open({ storage, storageKey, filterKey }) {
    const urlAdapter = createMemoryAdapter();
    const injector = createEnvironmentInjector(
      [],
      TestBed.inject(EnvironmentInjector)
    );
    const query = injectTableUrlState({
      urlAdapter,
      arrayExtraKeys: [filterKey],
      injector,
    });
    const groups = injectGroupCollapseUrlState({ urlAdapter, injector });
    const saved = injectSavedViews({
      storage,
      storageKey,
      urlAdapter,
      injector,
    });
    TestBed.tick();
    const run = (action: () => void): Promise<void> => {
      action();
      TestBed.tick();
      return Promise.resolve();
    };
    return Promise.resolve({
      change: ({ search, filter, folded }) =>
        run(() => {
          if (search !== undefined) query.setSearch(search);
          if (filter) query.setExtra(filterKey, [...filter]);
          if (folded) groups.onCollapsedGroupIdsChange([...folded]);
        }),
      save: (name) =>
        run(() => {
          saved.save(name);
        }),
      apply: (name) =>
        run(() => {
          saved.apply(name);
        }),
      shown() {
        const { search, extra } = query.state();
        const filter = extra[filterKey];
        return {
          search,
          filter: Array.isArray(filter) ? filter : [],
          folded: groups.collapsedGroupIds(),
        };
      },
      dispose() {
        injector.destroy();
        return Promise.resolve();
      },
    });
  },
};

describe("angular saved views conformance", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  for (const test of savedViewConformanceTests(driver, { expect }))
    it(test.name, test.run);
});
