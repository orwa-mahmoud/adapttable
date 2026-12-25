/**
 * The standard preset — `@adapttable/angular-aria/preset`.
 *
 * One import for the table most people want: every feature that is useful
 * with no configuration at all, drawn with this kit's own components. It is
 * assembled from the same public feature entries a caller would import by
 * hand and from the column-layout and filtering families, so nothing here is
 * reachable only through the preset, and the result is an ordinary array.
 *
 * A feature that cannot work without input is NOT in the zero-argument list.
 * Grouping with no key, bulk actions with no actions and saved views with no
 * options are inert; pass the option and the feature joins.
 */
import type {
  AdaptTableFeature,
  BulkAction,
  FilterDef,
  SavedViewsControllerOptions,
} from "@adapttable/angular";
import { standardFeatureList } from "@adapttable/angular/adapter";
import { bulkActions } from "@adapttable/angular-aria/bulk-actions";
import { cards } from "@adapttable/angular-aria/cards";
import { columnMenu } from "@adapttable/angular-aria/column-menu";
import { densityChooser } from "@adapttable/angular-aria/density";
import { exportCsv } from "@adapttable/angular-aria/export";
import { filters } from "@adapttable/angular-aria/filters";
import { findInTable } from "@adapttable/angular-aria/find-in-table";
import { fitColumns } from "@adapttable/angular-aria/fit-columns";
import { fullscreen } from "@adapttable/angular-aria/fullscreen";
import { grouping } from "@adapttable/angular-aria/grouping";
import { headerFilters } from "@adapttable/angular-aria/header-filters";
import { multiSort } from "@adapttable/angular-aria/multi-sort";
import { resizableColumns } from "@adapttable/angular-aria/resizable-columns";
import { savedViews } from "@adapttable/angular-aria/saved-views";
import { search } from "@adapttable/angular-aria/search";
import { statusBar } from "@adapttable/angular-aria/status-bar";
import {
  urlState,
  type UrlStateFeatureOptions,
} from "@adapttable/angular-aria/url-state";

/**
 * Options for the standard preset's configured members.
 *
 * @public
 */
export interface StandardFeatureOptions<TRow> {
  /** Group rows by one key or a list of them. */
  readonly grouping?: string | readonly string[];
  /** Actions offered by the selection toolbar. */
  readonly bulkActions?: readonly BulkAction[];
  /** Declarative filter definitions. */
  readonly filters?: readonly FilterDef<TRow>[];
  /** Saved-view persistence and naming. */
  readonly savedViews?: SavedViewsControllerOptions;
  /**
   * The namespace and adapter of the view kept in the address. `false` keeps
   * the view in memory.
   */
  readonly urlState?: UrlStateFeatureOptions | false;
  /** Show Find in the toolbar; keyboard Find works without it. */
  readonly findButton?: boolean;
}

/**
 * The features a good table has by default, drawn with this kit's controls.
 *
 * @param options - Which configured members to add.
 * @returns The feature list.
 *
 * @public
 */
export function standardFeatures<TRow>(
  options: StandardFeatureOptions<TRow> = {}
): AdaptTableFeature[] {
  return standardFeatureList<
    AdaptTableFeature,
    BulkAction,
    FilterDef<TRow>,
    SavedViewsControllerOptions
  >(
    {
      cards,
      search,
      urlState: () =>
        urlState(options.urlState === false ? undefined : options.urlState),
      columnMenu,
      densityChooser,
      exportCsv: () => exportCsv(),
      findInTable,
      fitColumns,
      fullscreen,
      headerFilters,
      multiSort,
      resizableColumns,
      statusBar,
      grouping: (groupBy) => grouping(groupBy),
      bulkActions,
      filters: (defs) => filters(defs),
      savedViews,
    },
    { ...options, urlState: options.urlState === false ? false : undefined }
  );
}
