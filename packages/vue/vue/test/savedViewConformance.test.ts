import { createMemoryAdapter } from "@adapttable/core";
import {
  type SavedViewDriver,
  savedViewConformanceTests,
} from "@adapttable/core/conformance";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import { useGroupCollapseUrlState } from "../src/url/useGroupCollapseUrlState";
import { useSavedViews } from "../src/url/useSavedViews";
import { useTableUrlState } from "../src/url/useTableUrlState";

const driver: SavedViewDriver = {
  name: "vue",
  open({ storage, storageKey, filterKey }) {
    const urlAdapter = createMemoryAdapter();
    const scope = effectScope();
    const table = scope.run(() => ({
      query: useTableUrlState({ urlAdapter, arrayExtraKeys: [filterKey] }),
      groups: useGroupCollapseUrlState({ urlAdapter }),
      saved: useSavedViews({ storage, storageKey, urlAdapter }),
    }));
    if (!table) throw new Error("The scope ran nothing.");
    const { query, groups, saved } = table;
    return Promise.resolve({
      change({ search, filter, folded }) {
        if (search !== undefined) query.setSearch(search);
        if (filter) query.setExtra(filterKey, [...filter]);
        if (folded) groups.onCollapsedGroupIdsChange([...folded]);
        return Promise.resolve();
      },
      save(name) {
        saved.save(name);
        return Promise.resolve();
      },
      apply(name) {
        saved.apply(name);
        return Promise.resolve();
      },
      shown() {
        const filter = query.state.value.extra[filterKey];
        return {
          search: query.state.value.search,
          filter: Array.isArray(filter) ? filter : [],
          folded: groups.collapsedGroupIds.value,
        };
      },
      dispose() {
        scope.stop();
        return Promise.resolve();
      },
    });
  },
};

describe("vue saved views conformance", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  for (const test of savedViewConformanceTests(driver, { expect }))
    it(test.name, test.run);
});
