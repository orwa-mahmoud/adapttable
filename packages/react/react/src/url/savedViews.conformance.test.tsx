import { createMemoryAdapter } from "@adapttable/core";
import {
  type SavedViewDriver,
  savedViewConformanceTests,
} from "@adapttable/core/conformance";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGroupCollapseUrlState } from "./useGroupCollapseUrlState";
import { useSavedViews } from "./useSavedViews";
import { useTableUrlState } from "./useTableUrlState";

const driver: SavedViewDriver = {
  name: "react",
  open({ storage, storageKey, filterKey }) {
    const urlAdapter = createMemoryAdapter();
    const arrayExtraKeys = [filterKey];
    const { result, unmount } = renderHook(() => ({
      query: useTableUrlState({ urlAdapter, arrayExtraKeys }),
      groups: useGroupCollapseUrlState({ urlAdapter }),
      saved: useSavedViews({ storage, storageKey, urlAdapter }),
    }));
    const run = (action: () => void): Promise<void> => {
      act(action);
      return Promise.resolve();
    };
    return Promise.resolve({
      change: ({ search, filter, folded }) =>
        run(() => {
          const { query, groups } = result.current;
          if (search !== undefined) query.setSearch(search);
          if (filter) query.setExtra(filterKey, [...filter]);
          if (folded) groups.onCollapsedGroupIdsChange([...folded]);
        }),
      save: (name) =>
        run(() => {
          result.current.saved.save(name);
        }),
      apply: (name) =>
        run(() => {
          result.current.saved.apply(name);
        }),
      shown() {
        const { query, groups } = result.current;
        const filter = query.extra[filterKey];
        return {
          search: query.search,
          filter: Array.isArray(filter) ? filter : [],
          folded: groups.collapsedGroupIds,
        };
      },
      dispose() {
        unmount();
        return Promise.resolve();
      },
    });
  },
};

describe("react saved views conformance", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  for (const test of savedViewConformanceTests(driver, { expect }))
    it(test.name, test.run);
});
