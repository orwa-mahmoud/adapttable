import { beforeEach, describe, expect, it, vi } from "vitest";

import { createMemoryAdapter } from "../url/historyAdapter";
import { createSavedViewsController } from "../url/savedViewsController";
import { groupCollapseSlice } from "../url/viewStateSlices";
import {
  createTableViewStore,
  createUrlSliceStore,
} from "../url/viewStateStore";
import {
  type SavedViewDriver,
  savedViewConformanceTests,
} from "./savedViewConformance";

/** A table on core's own stores. */
const driver: SavedViewDriver = {
  name: "memory",
  open({ storage, storageKey, filterKey }) {
    const adapter = createMemoryAdapter();
    const query = createTableViewStore(
      { adapter },
      { arrayExtraKeys: [filterKey] }
    );
    const groups = createUrlSliceStore({ adapter }, groupCollapseSlice, {});
    const views = createSavedViewsController({
      storage,
      storageKey,
      urlAdapter: adapter,
    });
    const releases = [
      query.subscribe(() => undefined),
      groups.subscribe(() => undefined),
      views.connect(),
    ];
    return Promise.resolve({
      change({ search, filter, folded }) {
        if (search !== undefined) query.setSearch(search);
        if (filter) query.setExtra(filterKey, [...filter]);
        if (folded) groups.set([...folded]);
        return Promise.resolve();
      },
      save(name) {
        views.save(name);
        return Promise.resolve();
      },
      apply(name) {
        views.apply(name);
        return Promise.resolve();
      },
      shown() {
        const { search, extra } = query.getSnapshot();
        const filter = extra[filterKey];
        return {
          search,
          filter: Array.isArray(filter) ? filter : [],
          folded: groups.getSnapshot(),
        };
      },
      dispose() {
        for (const release of releases) release();
        return Promise.resolve();
      },
    });
  },
};

describe("savedViewConformanceTests", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it.each(savedViewConformanceTests(driver, { expect }))(
    "$name",
    async (testCase) => {
      await testCase.run();
    }
  );
});
