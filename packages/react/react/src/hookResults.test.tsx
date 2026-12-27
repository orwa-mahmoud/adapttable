import type { FilterDef } from "@adapttable/core";
import { resolveLabels } from "@adapttable/core/locale";
import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { useBulkActionRunner } from "./actions/useBulkActionRunner";
import { useBulkBarState } from "./actions/useBulkBarState";
import { useFilterTriggerToggle } from "./chrome/toolbarChrome";
import type { ColumnDef } from "./columnDef";
import { useColumnDragState } from "./columns/columnReorder";
import { useColumnLayoutStorageState } from "./columns/useColumnLayoutStorageState";
import { useTableEditHistory } from "./editing/editHistory";
import { useResolvedDensity } from "./features/densityStateKey";
import { useChecklistFilter } from "./filters/checklist";
import {
  useRangeFilterWidget,
  useTextFilterWidget,
} from "./filters/filterForm";
import { useHeaderFilterOverlay } from "./filters/headerFilterOverlay";
import { useFilterOptions } from "./filters/useFilterOptions";
import { useFormulaUrlState } from "./formula/useFormulaUrlState";
import { useOverlayTransition } from "./hooks/useOverlayTransition";
import { useFullscreen } from "./layout/useFullscreen";
import { useHorizontalOverflow } from "./layout/useHorizontalOverflow";
import { useOffsetHeight } from "./layout/useOffsetHeight";
import { useStickyToolbarLayout } from "./layout/useStickyToolbarLayout";
import { usePivotUrlState } from "./pivot/pivotUrlState";
import { useChangedCellFlash } from "./rows/changedCellFlash";
import { useHighlight } from "./rows/useHighlight";
import { useSelection } from "./selection/useSelection";
import { useFrontendData } from "./source/useFrontendData";
import { useRowPatchStream } from "./stream/useRowPatchStream";
import { useLazyChildren } from "./tree/useLazyChildren";
import { createMemoryAdapter } from "./url/adapter";
import { useColumnLayoutUrlState } from "./url/useColumnLayoutUrlState";
import { useDensityUrlState } from "./url/useDensityUrlState";
import { useGroupCollapseUrlState } from "./url/useGroupCollapseUrlState";
import { useLocalTableViewState } from "./url/useLocalTableViewState";
import { useRowPinningUrlState } from "./url/useRowPinningUrlState";
import { useTableUrlState } from "./url/useTableUrlState";
import { useDataTable } from "./useDataTable/useDataTable";
import { useSearchInput } from "./useDataTable/useSearchInput";
import { useTableChrome } from "./useTableChrome";
import { usePlainChromeBodyData } from "./virtual/usePlainChromeBodyData";

interface Person {
  id: string;
  name: string;
  city: string;
  age: number;
}

const data: Person[] = [
  { id: "1", name: "Ada", city: "Dubai", age: 36 },
  { id: "2", name: "Linus", city: "Riyadh", age: 54 },
];
const columns: ColumnDef<Person>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name, sortable: true },
  { key: "city", header: "City", accessor: (row) => row.city },
];
const city: FilterDef<Person> = {
  key: "city",
  label: "City",
  type: "select",
  options: [
    { value: "Dubai", label: "Dubai" },
    { value: "Riyadh", label: "Riyadh" },
  ],
};
const age: FilterDef<Person> = { key: "age", label: "Age", type: "number" };
const name: FilterDef<Person> = { key: "name", label: "Name", type: "text" };

const rowKey = (row: Person): string => row.id;
const noop = (): undefined => undefined;
const urlAdapter = createMemoryAdapter("");
const labels = resolveLabels({});
const root = document.createElement("div");
const lazyChildren = { getRowId: rowKey, hasLoadedChildren: () => true };
const selectedIds = ["1"];

const useSource = () => useFrontendData<Person>({ data, columns, urlAdapter });
const usePlainBody = () => {
  const props = { data, columns, rowKey, source: useSource() };
  return usePlainChromeBodyData(useTableChrome(props), props);
};
const useBulkBar = () =>
  useBulkBarState({
    selection: useSelection({ rows: data, getId: rowKey, selectedIds }),
    total: data.length,
    confirm: noop,
    labels,
  });

const hooks: Record<string, () => object> = {
  useDataTable: () => useDataTable({ columns, rowKey, source: useSource() }),
  useTableUrlState: () => useTableUrlState({ urlAdapter }),
  useLocalTableViewState: () => useLocalTableViewState(),
  useColumnLayoutUrlState: () => useColumnLayoutUrlState({ urlAdapter }),
  useDensityUrlState: () => useDensityUrlState({ urlAdapter }),
  useGroupCollapseUrlState: () => useGroupCollapseUrlState({ urlAdapter }),
  useRowPinningUrlState: () => useRowPinningUrlState({ urlAdapter }),
  useColumnLayoutStorageState: () =>
    useColumnLayoutStorageState({ storageKey: "hook-results" }),
  useBulkActionRunner: () =>
    useBulkActionRunner({
      confirm: noop,
      cancelLabel: "Cancel",
      onComplete: noop,
    }),
  useBulkBarState: useBulkBar,
  useColumnDragState: () => useColumnDragState(),
  useTableEditHistory: () =>
    useTableEditHistory({ editHistory: true, columns, onCellEdit: noop }),
  useResolvedDensity: () => useResolvedDensity({}),
  useChecklistFilter: () => useChecklistFilter(city, useSource()),
  useRangeFilterWidget: () => useRangeFilterWidget(age, useSource()),
  useTextFilterWidget: () => useTextFilterWidget(name, useSource()),
  useHeaderFilterOverlay: () =>
    useHeaderFilterOverlay({ source: useSource(), def: city }),
  useFilterOptions: () => useFilterOptions(city),
  useFilterTriggerToggle: () => useFilterTriggerToggle(false, noop),
  useFullscreen: () => useFullscreen(root),
  useHorizontalOverflow: () => useHorizontalOverflow(),
  useOffsetHeight: () => useOffsetHeight(),
  useStickyToolbarLayout: () => useStickyToolbarLayout(true, 8),
  useOverlayTransition: () => useOverlayTransition(true),
  useHighlight: () => useHighlight(true),
  useLazyChildren: () => useLazyChildren<Person>(lazyChildren),
  useSearchInput: () => useSearchInput("", noop),
  usePlainChromeBodyData: usePlainBody,
  usePivotUrlState: () => usePivotUrlState({ urlAdapter }),
  useFormulaUrlState: () => useFormulaUrlState({ urlAdapter }),
  useChangedCellFlash: () => useChangedCellFlash({ enabled: true }),
  useRowPatchStream: () =>
    useRowPatchStream<Person>({ getRowId: rowKey, onPatch: noop }),
};

it.each(Object.entries(hooks))(
  "%s hands back the same result while nothing changes",
  (_, hook) => {
    const { result, rerender } = renderHook(hook);
    rerender();
    const before = result.current;
    rerender();
    expect(result.current).toBe(before);
  }
);

it("hands back a new result once an entry changes", () => {
  const { result, rerender } = renderHook(
    ({ rows }) =>
      useDataTable({
        columns,
        rowKey,
        source: useFrontendData<Person>({ data: rows, columns, urlAdapter }),
      }),
    { initialProps: { rows: data } }
  );
  const before = result.current;
  rerender({ rows: data.slice(1) });
  expect(result.current).not.toBe(before);
  expect(result.current.rows.map((row) => row.name)).toEqual(["Linus"]);
});
