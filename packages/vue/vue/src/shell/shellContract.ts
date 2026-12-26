import {
  type BulkAction,
  type CellEdit,
  type CellRange,
  type ConfirmHandler,
  type FilterDef,
  type FilterTypeSpec,
  type RowAction,
  type TableDensity,
  type TableQueryListener,
  type TableSource,
  type UrlStateAdapter,
} from "@adapttable/core";
import {
  type ActiveFilterChip,
  type ChipLabelResolver,
  type FeatureListEntry,
  type FilterEngine,
  type RuntimeChromeInput,
  type TableAssistantProps,
  type TableRuntime,
  type TableRuntimeView,
} from "@adapttable/core/binding";
import { type MaybeRefOrGetter, type VNodeChild } from "vue";

import type { SummaryRowFn } from "../aggregate/aggregate";
import { type FooterContext } from "../columnDef";
import type { TableEditingOptions } from "../editing/editingModels";
import type { CardParts } from "../features/cardParts";
import type { useSearchField } from "../features/searchParts";
import {
  type ComposedFeature,
  type FeatureMountContext,
} from "../features/tableFeature";
import type { tableAddress } from "../features/urlState";
import type { useFilterTier } from "../filters/filterTier";
import type {
  ColumnGroupToggleDraw,
  HeaderGroupsDraw,
} from "../layout/headerRows";
import {
  type RowActionControlsProjector,
  type TableBodyProjector,
} from "../layout/modelChannels";
import type { statusFigures } from "../navigation/statusFigures";
import type { RowSelection } from "../selection/selection";
import type { SelectionParts } from "../selection/tableSelection";
import { type UseFrontendDataOptions } from "../source/useFrontendData";
import { type MaybeRefOrGetterOptional } from "../store";
import type { createUrlViewStores } from "../url/movableViewStores";
import { type UseDataTableOptions } from "../useDataTable";

export interface DataTableSurface {
  scrollElement(): HTMLElement | null;
  rootElement?(): HTMLElement | null;
}
export interface DataTableHandle<TRow> {
  readonly runtime: TableRuntime<TRow>;
  readonly getView: () => TableRuntimeView<TRow> | undefined;
  focus(): void;
}
export interface UseDataTableShellOptions<TRow>
  extends
    Omit<
      UseDataTableOptions<TRow>,
      "source" | "selection" | "onColumnRename" | "liveColumnLayout"
    >,
    Omit<
      UseFrontendDataOptions<TRow>,
      | "data"
      | "urlAdapter"
      | "urlSync"
      | "urlKey"
      | keyof UseDataTableOptions<TRow>
    > {
  readonly source?: MaybeRefOrGetterOptional<TableSource<TRow>>;
  /** Bound the rendered scroll body; CSS lengths are measured after mount. */
  readonly maxHeight?: number | string;
  /**
   * Frontend tier: every row; the table filters, sorts and pages them. A
   * server table passes a server `source` (`useServerData`) instead.
   */
  readonly data?: MaybeRefOrGetter<readonly TRow[]>;
  /**
   * Frontend tier: told of each committed change to page, page size,
   * search, sort and filters, never of the mount.
   */
  readonly onViewChange?: TableQueryListener;
  readonly features?: MaybeRefOrGetterOptional<
    readonly FeatureListEntry<ComposedFeature<NoInfer<TRow>>>[]
  >;
  readonly assistant?: MaybeRefOrGetterOptional<
    TableAssistantProps<VNodeChild>
  >;
  /** Maps the current source row scope to rendered footer values. */
  readonly summaryRow?: SummaryRowFn<TRow>;
  /** Table-wide fallback for columns without a footer renderer. */
  readonly footer?: (context: FooterContext<TRow>) => VNodeChild;
  readonly confirm?: ConfirmHandler;
  readonly density?: MaybeRefOrGetterOptional<TableDensity>;
  /**
   * Animate rows and cards as they mount. Off by default. Skipped when the
   * reader prefers reduced motion.
   */
  readonly animate?: MaybeRefOrGetterOptional<boolean>;
  readonly defaultDensity?: TableDensity;
  readonly onDensityChange?: (next: TableDensity) => void;
  readonly runtimeChannels?: MaybeRefOrGetter<
    Pick<
      RuntimeChromeInput<TRow>,
      | "filterDefs"
      | "filterRegistry"
      | "grouping"
      | "tree"
      | "editing"
      | "rowPinning"
    >
  >;
}
export interface ResolvedTableOptions<TRow>
  extends
    UseDataTableShellOptions<TRow>,
    Partial<
      Omit<
        TableEditingOptions<TRow>,
        "rows" | "columns" | "rowKey" | "featureHost"
      >
    > {
  readonly editingModel?: (
    context: FeatureMountContext<TRow>
  ) => void | (() => void);
  /** Set by a layout feature: what applies the table's column layout. */
  readonly columnLayoutModel?: (
    context: FeatureMountContext<TRow>
  ) => void | (() => void);
  readonly bodyModel?: TableBodyProjector<TRow>;
  /** Set by a column-groups feature: what draws the headers over groups. */
  readonly headerGroups?: HeaderGroupsDraw;
  /** Set by `collapsibleColumnGroups()`: the kit's group toggle. */
  readonly columnGroupToggle?: ColumnGroupToggleDraw;
  /** Set by `cards()`: what draws the rows as cards. */
  readonly cardParts?: CardParts;
  /** Set by `urlState()`: the table's namespace in the address. */
  readonly urlKey?: MaybeRefOrGetterOptional<string>;
  /** Set by `urlState()`: the host's adapter, if it gave one. */
  readonly urlAdapter?: MaybeRefOrGetterOptional<UrlStateAdapter>;
  /** Set by `urlState()`: finds the adapter the table writes to. */
  readonly tableAddress?: typeof tableAddress;
  /** Set by `urlState()` and `savedViews()`: the stores over a query string. */
  readonly viewStores?: typeof createUrlViewStores;
  /** Set by `search()`: what keeps the search field's text. */
  readonly searchModel?: typeof useSearchField;
  /** Set by `selection()` and `bulkActions()`: what selects rows. */
  readonly selectionParts?: SelectionParts;
  /** Set by `selection()`: rows can be selected. */
  readonly selectable?: MaybeRefOrGetter<boolean>;
  /** Set by `selection()`: the host's selection. */
  readonly selectedIds?: MaybeRefOrGetterOptional<readonly string[]>;
  /** Set by `selection()`: the table's own selection to start from. */
  readonly defaultSelectedIds?: readonly string[];
  /** Set by `selection()`: the selection changed. */
  readonly onSelectionChange?: (ids: string[]) => void;
  /** Set by `selection()`: the id a row is selected by. */
  readonly selectionGetId?: (row: TRow) => string;
  /** Set by `selection({ getId })`: the selection, told by row key. */
  readonly selectionByRowKey?: (
    selection: RowSelection,
    input: () => {
      readonly rows: readonly TRow[];
      readonly rowKey: (row: TRow) => string;
      readonly getId: (row: TRow) => string;
    }
  ) => RowSelection;
  readonly filterEngine?: FilterEngine;
  /** Set by a feature with a filter engine: the filter half of the data. */
  readonly filterTier?: typeof useFilterTier;
  readonly filters?: readonly FilterDef<TRow>[];
  /** Set by `filters()`: whether the panel draws the per-field form. */
  readonly filterFields?: boolean;
  readonly filterTypes?: readonly FilterTypeSpec[];
  /** Set by `filters()`: chips the host adds after the table's own. */
  readonly extraChips?: readonly ActiveFilterChip[];
  /** Set by `filters()`: labels for the chips of the table's filters. */
  readonly filterLabels?: Readonly<Record<string, ChipLabelResolver>>;
  readonly rowActionControls?: RowActionControlsProjector<TRow>;
  readonly undoRedoButtons?: boolean;
  readonly columnSelectionCheckbox?: boolean;
  readonly enableColumnMenu?: boolean;
  readonly statusBar?: boolean;
  /** Set by a feature with a status strip: what the strip prints. */
  readonly statusFigures?: typeof statusFigures;
  readonly onCellRangeChange?: (range: CellRange | null) => void;
  readonly onCellCut?: (range: CellRange) => void;
  readonly onCellPaste?: (edits: CellEdit<TRow>[]) => unknown;
  readonly onCellFill?: (edits: CellEdit<TRow>[]) => unknown;
  readonly rowActions?: readonly RowAction<TRow>[];
  readonly bulkActions?: readonly BulkAction[];
  readonly [key: string]: unknown;
}
