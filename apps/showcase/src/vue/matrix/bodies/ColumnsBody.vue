<script setup lang="ts">
/** Column management, matching ColumnsDemo.tsx through the selected kit. */
import { type ColumnDef, useColumnLayoutUrlState } from "@adapttable/vue";
import { xlsxWriter } from "@adapttable/vue/xlsx";
import { shallowRef } from "vue";

import { pageDefaultsFor, rosterFor } from "../../../casts";
import { inWideOrder, roleColumn } from "../../../shared/peopleTable";
import {
  currentDataLocale,
  peopleColumns,
  type Person,
  rowKey,
  TABLE_PRESENTATION,
} from "../data";
import { KitTable } from "../KitTable";
import { pageChromeFeatures } from "../pageChrome";
import { useShowcaseKit } from "../showcaseKit";

const kit = useShowcaseKit();
const ROWS = rosterFor("columns");
const PAGE_DEFAULTS = pageDefaultsFor("columns");
// This deliberately wide demo needs width floors: automatic table layout
// may shrink preferred widths until there is no overflow to demonstrate.
const columns = shallowRef<readonly ColumnDef<Person>[]>(
  inWideOrder([
    ...peopleColumns(kit).map((column) => ({
      ...column,
      renameable: true,
      minWidth: typeof column.width === "number" ? column.width : undefined,
    })),
    { ...roleColumn(currentDataLocale()), width: 220, minWidth: 220 },
  ])
);
function renameColumn(key: string, name: string): void {
  columns.value = columns.value.map((column) =>
    column.key === key ? { ...column, header: name } : column
  );
}
const { layout, onLayoutChange } = useColumnLayoutUrlState({
  urlKey: "cols",
  defaultColumnLayout: { pinned: { person: "start" } },
});
const pageFeatures = [
  kit.columnMenu({ onRename: renameColumn }),
  kit.densityChooser(),
  kit.cellNavigation(),
  kit.exportCsv<Person>({
    scope: "range",
    writer: xlsxWriter({ sheetName: "People" }),
    filename: "people.xlsx",
  }),
];
const chrome = pageChromeFeatures(kit, { urlKey: "cols" });
const features = [...pageFeatures, ...chrome];
</script>

<template>
  <div class="mx-demo">
    <div class="hint-row">
      <span class="hint">Pin a column to the start</span>
      <span class="hint">drag a column edge to resize</span>
      <span class="hint">Columns menu reorders and hides</span>
      <span class="hint">Shift+arrow selects a range to export</span>
    </div>
    <div class="mx-demo__body">
      <KitTable
        v-bind="TABLE_PRESENTATION"
        :column-layout="layout"
        table-label="People"
        url-key="cols"
        :data="ROWS"
        :columns="columns"
        :row-key="rowKey"
        :defaults="PAGE_DEFAULTS"
        :features="features"
        @update:column-layout="onLayoutChange"
      />
    </div>
  </div>
</template>
