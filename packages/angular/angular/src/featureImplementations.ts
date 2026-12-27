/**
 * The keys feature factories file their code under.
 *
 * The table reaches a feature's code through these keys instead of importing
 * it, so a table bundles only the code of the features it composes.
 */
import type {
  buildTreeEntries,
  KeyedVirtualization,
  TableLabels,
  TableVirtualization,
} from "@adapttable/core";
import {
  type closeFailedTreeNode,
  type createGroupingPanelController,
  type createRowReorderController,
  featureStateKey,
  type groupFunctionsAnew,
  type groupingIgnoredWarning,
  type groupingPanelAggregations,
  type groupingPanelState,
  type groupingProjectionBundle,
  type groupingSourceOf,
  type isRowMovePending,
  type partitionPinnedRows,
  type projectGrouping,
  type rememberedGroupTotals,
  type rowPinningControl,
  type rowReorderRowAttributes,
  type rowReorderRuntimeOptions,
  type RowReorderState,
  type toggleTreeNode,
  type treeExportExpandedIds,
} from "@adapttable/core/binding";
import type { asBatchGesture } from "@adapttable/core/editing";
import type { Injector, Signal, Type } from "@angular/core";

import type { columnLayoutFor } from "./columns/columnLayout";
import type { groupedHeader } from "./columns/groupedHeader";
import type { editableCellController } from "./editing/editableCellController";
import type { injectEditHistory } from "./editing/editHistory";
import type { EditHistoryWiring } from "./editing/editHistoryWiring";
import type { editingBundleFor } from "./editing/editingBundle";
import type { EditingView } from "./editing/editingView";
import type { injectExportCsv } from "./export/exportHandler";
import type { tableExport } from "./export/tableExport";
import type { injectFindInTable } from "./find/findInTable";
import type {
  findMarkAttrs,
  injectFindFocus,
  injectFindScroll,
  injectFindShortcut,
  injectFindWindowScroll,
} from "./find/findMarks";
import type { FindWiring } from "./find/findWiring";
import type { GridFocus, GridFocusInjectOptions } from "./focus/gridFocus";
import type { statusStrip } from "./focus/statusStrip";
import type { injectGroupCollapse } from "./grouping/groupCollapse";
import type { GroupedLayout } from "./grouping/groupedLayout";
import type { groupHeaders } from "./grouping/groupHeaders";
import type { groupingModel } from "./grouping/groupingModel";
import type { groupingPanelModel } from "./grouping/groupingPanelModel";
import type { injectGroupPaging } from "./grouping/groupPaging";
import type { FeatureNoticesImplementation } from "./layout/featureNotices";
import type { injectDensity, injectFullscreen } from "./layout/toolbar";
import type { rowActionsModel } from "./rows/rowActionsModel";
import type { injectRowPinning } from "./rows/rowPinning";
import type { rowPinningModel } from "./rows/rowPinningModel";
import type { rowReorderModel } from "./rows/rowReorderModel";
import type { SearchField } from "./searchContracts";
import type { selectionModel } from "./selection/selectionModel";
import type { injectLazyChildren } from "./tree/lazyChildren";
import type { injectTreeExpansion } from "./tree/treeExpansion";
import type { treeModel } from "./tree/treeModel";
import type { injectRowPinningUrlState } from "./url/rowPinningUrlState";
import type {
  injectTableUrlStateFor,
  urlAdapterFor,
} from "./url/tableUrlState";
import type { ViewsImplementation } from "./views/contracts";
import type {
  KeyedVirtualizationOptions,
  TableVirtualizationOptions,
} from "./virtual/tableVirtualization";

/**
 * The code the edit-history feature brings.
 *
 * @public
 */
export interface EditHistoryImplementation {
  /** Builds the history the toolbar and the grid record into. */
  readonly inject: typeof injectEditHistory;
  /** Records a batch save as one undo step. */
  readonly batchGesture: typeof asBatchGesture;
  /**
   * Joins the history to the table. `withFeatureImplementation` adds it to an
   * implementation without one.
   */
  readonly wiring?: EditHistoryWiring;
}

/**
 * The code the find-in-table feature brings.
 *
 * @public
 */
export interface FindInTableImplementation {
  /** Builds the live find state. */
  readonly state: typeof injectFindInTable;
  /** Opens the bar from the keyboard. */
  readonly shortcut: typeof injectFindShortcut;
  /** Scrolls the current match into view. */
  readonly scroll: typeof injectFindScroll;
  /** Moves grid focus to the current match. */
  readonly focus: typeof injectFindFocus;
  /** Renders the current match in a virtual window. */
  readonly windowScroll: typeof injectFindWindowScroll;
  /** Marks matching cells. */
  readonly markAttrs: typeof findMarkAttrs;
  /**
   * Joins find to the table. `withFeatureImplementation` adds it to an
   * implementation without one.
   */
  readonly wiring?: FindWiring;
}

/**
 * The code the row-reorder feature brings.
 *
 * @public
 */
export interface RowReorderImplementation {
  /** The drag and keyboard state machine. */
  readonly controller: typeof createRowReorderController;
  /** The controller's options from the live table. */
  readonly runtimeOptions: typeof rowReorderRuntimeOptions;
  /** A row's lifted and drop-target attributes, and the paint they carry. */
  readonly rowAttributes: (
    ...args: Parameters<typeof rowReorderRowAttributes>
  ) => ReturnType<RowReorderState<unknown>["rowAttrs"]>;
  /** Whether a row waits on the host to confirm its move. */
  readonly isMovePending: typeof isRowMovePending;
}

/**
 * The code the grouping features bring.
 *
 * @public
 */
export interface GroupingImplementation {
  /** Which groups are closed. */
  readonly collapse: typeof injectGroupCollapse;
  /** How many groups, and rows per group, are shown. */
  readonly paging: typeof injectGroupPaging;
  /** The fields of the source grouping reads. */
  readonly sourceOf: typeof groupingSourceOf;
  /** Why grouping cannot apply to a source, when it cannot. */
  readonly ignoredWarning: typeof groupingIgnoredWarning;
  /**
   * A totals mapper that reads a group's rows once per change. Without it the
   * host's own mapper is read.
   */
  readonly totals?: typeof rememberedGroupTotals;
  /** The group functions, to be asked again. Without it they are read as given. */
  readonly anew?: typeof groupFunctionsAnew;
  /** The grouped entries. */
  readonly project: typeof projectGrouping;
  /** The grouped model a kit renders. */
  readonly bundle: typeof groupingProjectionBundle;
}

/**
 * The code the grouping-panel feature brings.
 *
 * @public
 */
export interface GroupingPanelImplementation {
  /** The drag, keyboard and aggregate state machine. */
  readonly controller: typeof createGroupingPanelController;
  /** The panel's slot state. */
  readonly state: typeof groupingPanelState;
  /** Every active aggregation, and every column still on offer. */
  readonly aggregations: typeof groupingPanelAggregations;
}

/**
 * The code the tree feature brings.
 *
 * @public
 */
export interface TreeImplementation {
  /** Which nodes are open. */
  readonly expansion: typeof injectTreeExpansion;
  /** Children fetched as a node opens. */
  readonly lazyChildren: typeof injectLazyChildren;
  /** The walked hierarchy, in render order. */
  readonly entries: typeof buildTreeEntries;
  /** Every loaded node open, for an export of the whole tree. */
  readonly exportExpandedIds: typeof treeExportExpandedIds;
  /** Open or close a node, fetching its children as it opens. */
  readonly toggle: typeof toggleTreeNode;
  /** Close a node whose children failed to arrive. */
  readonly closeFailed: typeof closeFailedTreeNode;
}

/**
 * The code the row-pinning feature brings.
 *
 * @public
 */
export interface RowPinningImplementation {
  /** The pin lists the URL carries. */
  readonly url: typeof injectRowPinningUrlState;
  /** Whose pin lists win: the host's, the URL's or the table's own. */
  readonly control: typeof rowPinningControl;
  /** The live pin state and the pin actions. */
  readonly state: typeof injectRowPinning;
  /** Split the rows into the top stack, the body and the bottom stack. */
  readonly partition: typeof partitionPinnedRows;
}

/**
 * The code the virtualize feature brings.
 *
 * @public
 */
export interface VirtualizeImplementation {
  /**
   * Installs the row-window arithmetic before the table reads it. The
   * virtualize feature supplies it, so a table without windowing never loads
   * the arithmetic.
   */
  readonly ensureMath?: () => void;
  /** Windows the flat rows. */
  readonly flat: <TRow>(options: TableVirtualizationOptions<TRow>) => {
    readonly virtualization: Signal<TableVirtualization<TRow>>;
    readonly scrollToIndex: (index: number) => void;
  };
  /** Windows grouped entries and open tree nodes by key. */
  readonly keyed: (
    options: KeyedVirtualizationOptions
  ) => Signal<KeyedVirtualization>;
  /** Windows a custom view layout's lines, and scrolls one into view. */
  readonly lines: (options: KeyedVirtualizationOptions) => {
    readonly virtualization: Signal<KeyedVirtualization>;
    readonly scrollToIndex: (index: number) => void;
  };
}

/**
 * What a kit draws for its phone cards.
 *
 * @public
 */
export interface CardsImplementation {
  /**
   * The card list. Its inputs are `view`, `rowKey` and `maxHeight`, and it
   * exposes its `scrollElement()`.
   */
  readonly list: Type<{
    readonly scrollElement: () => HTMLElement | null | undefined;
  }>;
  /** The toolbar's sort choice. Its input is `view`. */
  readonly sortChoice: Type<unknown>;
}

/**
 * What a kit draws its search box with, and what runs the box.
 *
 * @public
 */
export interface SearchImplementation {
  /** The box over the table's committed term. */
  readonly field: (
    committed: Signal<string>,
    setSearch: (term: string) => void,
    delayMs: number,
    labels: Signal<Required<TableLabels>>,
    injector: Injector
  ) => SearchField;
  /** What draws it. Its input is `view`. */
  readonly control: Type<unknown>;
}

/**
 * The keys a feature files its code under, and the table reads it from.
 *
 * @public
 */
export const FEATURE_IMPLEMENTATIONS = {
  /** Keeps the view in a query string, from `urlState()` and `savedViews()`. */
  viewState: featureStateKey<typeof injectTableUrlStateFor>("view-state"),
  /** The address the table's state is kept in, from `urlState()`. */
  urlAdapter: featureStateKey<typeof urlAdapterFor>("url-adapter"),
  /** The density the chooser changes, from `densityChooser()`. */
  density: featureStateKey<typeof injectDensity>("density"),
  /** Takes the table fullscreen, from `fullscreen()`. */
  fullscreen: featureStateKey<typeof injectFullscreen>("fullscreen"),
  /** The phone cards, from a kit's `cards()`. */
  cards: featureStateKey<CardsImplementation>("cards"),
  /** The toolbar's search box, from a kit's `search()`. */
  search: featureStateKey<SearchImplementation>("search"),
  /** The live column layout, from every feature that reads or changes it. */
  columnLayout: featureStateKey<typeof columnLayoutFor>("column-layout"),
  /** The header rows over grouped columns, from the column-group features. */
  groupedHeader: featureStateKey<typeof groupedHeader>("grouped-header"),
  /** The editing controllers, from the editing features. */
  editing: featureStateKey<typeof editingBundleFor>("editing"),
  /** Opens one cell's editor from the keyboard, from the editing features. */
  editableCell: featureStateKey<typeof editableCellController>("editable-cell"),
  /** What the table draws for editing, from the editing features. */
  editingView: featureStateKey<EditingView>("editing-view"),
  /** Undo and redo, from `editHistory()`. */
  editHistory: featureStateKey<EditHistoryImplementation>("edit-history"),
  /** Find in table, from `findInTable()`. */
  findInTable: featureStateKey<FindInTableImplementation>("find-in-table"),
  /** The CSV export, from the export features. */
  exportCsv: featureStateKey<typeof injectExportCsv>("export-csv"),
  /** Runs the export over the table, from the same features. */
  tableExport: featureStateKey<typeof tableExport>("table-export"),
  /** Row drag and keyboard reorder, from `rowReorder()`. */
  rowReorder: featureStateKey<RowReorderImplementation>("row-reorder"),
  /** Builds the live reorder state over that code, from `rowReorder()`. */
  rowReorderModel: featureStateKey<typeof rowReorderModel>("row-reorder-model"),
  /** The grouped model, from `grouping()` and `groupingPanel()`. */
  grouping: featureStateKey<GroupingImplementation>("grouping"),
  /** Builds the live grouped rows over that code, from the same features. */
  groupingModel: featureStateKey<typeof groupingModel>("grouping-model"),
  /** Lays grouped rows out in the body, from the same features. */
  groupedLayout: featureStateKey<GroupedLayout>("grouped-layout"),
  /** The group headers' props, from the same features. */
  groupHeaders: featureStateKey<typeof groupHeaders>("group-headers"),
  /** The grouping strip, from `groupingPanel()`. */
  groupingPanel: featureStateKey<GroupingPanelImplementation>("grouping-panel"),
  /** Builds the strip's live state over that code, from `groupingPanel()`. */
  groupingPanelModel: featureStateKey<typeof groupingPanelModel>(
    "grouping-panel-model"
  ),
  /** Runs the host's row actions over the table, from `rowActions()`. */
  rowActions: featureStateKey<typeof rowActionsModel>("row-actions"),
  /**
   * Draws a row's actions, from a kit's `rowActions()` and `rowPinning()`. It
   * extends `AdaptRowActionsHost`.
   */
  rowActionButtons: featureStateKey<Type<unknown>>("row-action-buttons"),
  /**
   * Draws the reason a row action is blocked beside its button, from a kit's
   * `rowActions()`. Its inputs are `reason`, `button` and `item`.
   */
  rowActionHint: featureStateKey<Type<unknown>>("row-action-hint"),
  /** Pinned rows, from `rowPinning()`. */
  rowPinning: featureStateKey<RowPinningImplementation>("row-pinning"),
  /** Builds the live pins over that code, from `rowPinning()`. */
  rowPinningModel: featureStateKey<typeof rowPinningModel>("row-pinning-model"),
  /** Builds the live selection, from `selection()` and `bulkActions()`. */
  selection: featureStateKey<typeof selectionModel>("selection"),
  /**
   * Draws a selection checkbox, from a kit's `selection()` and
   * `bulkActions()`. It extends `AdaptSelectionCheckboxHost`.
   */
  selectionCheckbox: featureStateKey<Type<unknown>>("selection-checkbox"),
  /** The expandable tree, from `tree()`. */
  tree: featureStateKey<TreeImplementation>("tree"),
  /** Builds the live tree over that code, from `tree()`. */
  treeModel: featureStateKey<typeof treeModel>("tree-model"),
  /** The row window, from `virtualize()`. */
  virtualize: featureStateKey<VirtualizeImplementation>("virtualize"),
  /** View modes and custom layouts, from `views()`. */
  views: featureStateKey<ViewsImplementation>("views"),
  /** Builds what the table draws for filters, from the filter features. */
  filtersView: featureStateKey<(...inputs: never[]) => unknown>("filters-view"),
  /**
   * The composed features that cannot run, from every feature that can be
   * refused and from the status strip.
   */
  featureNotices:
    featureStateKey<FeatureNoticesImplementation>("feature-notices"),
  /** Builds the live row detail, from `rowDetail()` and `nestedTable()`. */
  rowDetailModel:
    featureStateKey<(...inputs: never[]) => unknown>("row-detail-model"),
  /** The status strip's props, from `statusBar()` and `selectionStats()`. */
  statusStrip: featureStateKey<typeof statusStrip>("status-strip"),
  /** Keyboard grid focus, from `cellNavigation()`. */
  gridFocus:
    featureStateKey<
      <TRow>(options: GridFocusInjectOptions<TRow>) => GridFocus<TRow>
    >("grid-focus"),
} as const;
