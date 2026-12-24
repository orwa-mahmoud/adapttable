/** The standard native table, composed from the public individual features. */
import {
  kitStandardFeatures,
  type StandardFeatureOptions,
  type StandardFeaturesFactory,
} from "@adapttable/vue/adapter";

import { bulkActions } from "./bulk-actions";
import { columnMenu } from "./column-menu";
import { densityChooser } from "./density";
import { exportCsv } from "./export";
import { type FilterDef, filters } from "./filters";
import { findInTable } from "./find-in-table";
import { fitColumns } from "./fit-columns";
import { fullscreen } from "./fullscreen";
import { grouping } from "./grouping";
import { headerFilters } from "./header-filters";
import { multiSort } from "./multi-sort";
import { resizableColumns } from "./resizable-columns";
import { savedViews, type UseSavedViewsOptions } from "./saved-views";
import { statusBar } from "./status-bar";

/** Compose native features; append a same-ID feature to replace its default. @public */
export const standardFeatures = (<TRow>(
  options?: StandardFeatureOptions<TRow>
) =>
  kitStandardFeatures<TRow>(
    {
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
    },
    options
  )) as StandardFeaturesFactory;
export type { FilterDef } from "@adapttable/vue";
export type { UseSavedViewsOptions } from "@adapttable/vue";
export type { StandardFeatureOptions } from "@adapttable/vue/adapter";
