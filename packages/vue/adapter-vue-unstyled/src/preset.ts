/** The standard native table, composed from the public individual features. */
import { createKitStandardFeatures } from "@adapttable/vue/adapter";

import { bulkActions } from "./bulk-actions";
import { cards } from "./cards";
import { columnMenu } from "./column-menu";
import { densityChooser } from "./density";
import { exportCsv } from "./export";
import { filters } from "./filters";
import { findInTable } from "./find-in-table";
import { fitColumns } from "./fit-columns";
import { fullscreen } from "./fullscreen";
import { grouping } from "./grouping";
import { headerFilters } from "./header-filters";
import { multiSort } from "./multi-sort";
import { resizableColumns } from "./resizable-columns";
import { savedViews } from "./saved-views";
import { search } from "./search";
import { statusBar } from "./status-bar";
import { urlState } from "./url-state";

/** Compose native features; append a same-ID feature to replace its default. @public */
export const standardFeatures = /* @__PURE__ */ createKitStandardFeatures(
  () => ({
    cards,
    search,
    urlState,
    columnMenu,
    densityChooser,
    exportCsv,
    findInTable,
    fitColumns,
    fullscreen,
    headerFilters,
    multiSort,
    resizableColumns,
    statusBar,
    grouping,
    bulkActions,
    filters,
    savedViews,
  })
);
export type { FilterDef } from "@adapttable/vue";
export type { UseSavedViewsOptions } from "@adapttable/vue";
export type { StandardFeatureOptions } from "@adapttable/vue/adapter";
