/**
 * The standard preset — `@adapttable/taiga-ui/preset`.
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
import { bulkActions } from "@adapttable/taiga-ui/bulk-actions";
import { cards } from "@adapttable/taiga-ui/cards";
import { columnMenu } from "@adapttable/taiga-ui/column-menu";
import { densityChooser } from "@adapttable/taiga-ui/density";
import { exportCsv } from "@adapttable/taiga-ui/export";
import { filters } from "@adapttable/taiga-ui/filters";
import { findInTable } from "@adapttable/taiga-ui/find-in-table";
import { fitColumns } from "@adapttable/taiga-ui/fit-columns";
import { fullscreen } from "@adapttable/taiga-ui/fullscreen";
import { grouping } from "@adapttable/taiga-ui/grouping";
import { headerFilters } from "@adapttable/taiga-ui/header-filters";
import { multiSort } from "@adapttable/taiga-ui/multi-sort";
import { resizableColumns } from "@adapttable/taiga-ui/resizable-columns";
import { savedViews } from "@adapttable/taiga-ui/saved-views";
import { search } from "@adapttable/taiga-ui/search";
import { statusBar } from "@adapttable/taiga-ui/status-bar";
import {
  urlState,
  type UrlStateFeatureOptions,
} from "@adapttable/taiga-ui/url-state";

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
