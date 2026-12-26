/**
 * The standard preset — `@adapttable/angular-unstyled/preset`.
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
import { bulkActions } from "@adapttable/angular-unstyled/bulk-actions";
import { cards } from "@adapttable/angular-unstyled/cards";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { densityChooser } from "@adapttable/angular-unstyled/density";
import { exportCsv } from "@adapttable/angular-unstyled/export";
import { filters } from "@adapttable/angular-unstyled/filters";
import { findInTable } from "@adapttable/angular-unstyled/find-in-table";
import { fitColumns } from "@adapttable/angular-unstyled/fit-columns";
import { fullscreen } from "@adapttable/angular-unstyled/fullscreen";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { headerFilters } from "@adapttable/angular-unstyled/header-filters";
import { multiSort } from "@adapttable/angular-unstyled/multi-sort";
import { resizableColumns } from "@adapttable/angular-unstyled/resizable-columns";
import { savedViews } from "@adapttable/angular-unstyled/saved-views";
import { search } from "@adapttable/angular-unstyled/search";
import { statusBar } from "@adapttable/angular-unstyled/status-bar";
import {
  urlState,
  type UrlStateFeatureOptions,
} from "@adapttable/angular-unstyled/url-state";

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
