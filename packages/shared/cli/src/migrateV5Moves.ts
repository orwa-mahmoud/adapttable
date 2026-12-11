/**
 * The values v5 moved off `@adapttable/core`, as data for the v5 codemod.
 * Their types stay on `@adapttable/core`; only the runtime values moved.
 */

/** Values that left `@adapttable/core`, by the entry that serves them now. */
const CORE_V5_GROUPS = {
  "@adapttable/core/binding": {
    applyTableUrlState: true,
    approvalArgumentPairs: true,
    approvalReview: true,
    approvalValueText: true,
    bindFeatureHostFn: true,
    captureTableUrlState: true,
    CHECKLIST_ITEM_HEIGHT: true,
    CHECKLIST_LIST_HEIGHT: true,
    CHECKLIST_VIRTUALIZE_AT: true,
    closeFailedTreeNode: true,
    contextMenuCopyTarget: true,
    contextMenuItems: true,
    createGroupingPanelController: true,
    DEFAULT_SHORTCUTS: true,
    DELETE_ROW_ACTION_KEY: true,
    deserializeFormulaColumns: true,
    deserializePivot: true,
    deserializePivotState: true,
    devWarn: true,
    DUPLICATE_ROW_ACTION_KEY: true,
    edgePinStyle: true,
    EMPTY_ROW_PIN_STATE: true,
    FILTER_PREFIX: true,
    filterDefForColumn: true,
    filterOpLabel: true,
    filterTreeChipLabel: true,
    finiteSparklineValues: true,
    groupingIgnoredWarning: true,
    groupingPanelAggregations: true,
    groupingProjectionBundle: true,
    groupingSourceOf: true,
    isDeclarativeFilters: true,
    isEmptyFilterValue: true,
    MAX_LIMIT: true,
    nestedTableDefaults: true,
    paginationSlots: true,
    PARAM_COL_HIDDEN: true,
    PARAM_DENSITY: true,
    PARAM_FIND: true,
    PARAM_FORMULA: true,
    PARAM_GROUP_AGGREGATES: true,
    PARAM_GROUP_BY: true,
    PARAM_GROUP_CLOSED: true,
    PARAM_LIMIT: true,
    PARAM_PAGE: true,
    PARAM_PIVOT: true,
    PARAM_SEARCH: true,
    PARAM_SORT_BY: true,
    PARAM_SORT_DIR: true,
    parseBooleanChoice: true,
    parseTableUrlState: true,
    partitionPinnedRows: true,
    PIN_BOTTOM_ACTION_KEY: true,
    PIN_TOP_ACTION_KEY: true,
    PIN_Z: true,
    pinnedCellStyle: true,
    projectGrouping: true,
    readCollapsedGroups: true,
    readColumnLayout: true,
    readExtra: true,
    readFilterTreeParam: true,
    readLimit: true,
    readPage: true,
    readRowPins: true,
    readSortDir: true,
    readSortLevels: true,
    REORDER_COLUMN_KEY: true,
    resolveCommitValue: true,
    resolveContextTarget: true,
    rowIsDirty: true,
    rowPinningControl: true,
    rowReorderRuntimeOptions: true,
    scalarFilterText: true,
    serializeFormulaColumns: true,
    serializePivot: true,
    serializePivotState: true,
    sparklineExportValue: true,
    sparklineSummary: true,
    toggleTreeNode: true,
    treeExportExpandedIds: true,
    UNPIN_ROW_ACTION_KEY: true,
    updateTableUrlState: true,
    virtualItemMeta: true,
    writeCollapsedGroups: true,
    writeColumnLayout: true,
    writeExtra: true,
    writeFilterTreeParam: true,
    writeRowPins: true,
    writeSortLevels: true,
  },
  "@adapttable/core/engine": {
    createTableEngine: true,
  },
  "@adapttable/core/export": {
    buildExportTable: true,
    buildTableCsv: true,
    csvWriter: true,
    deferredExportWriter: true,
    deferredPdfWriter: true,
    deferredXlsxWriter: true,
    downloadCsv: true,
    downloadExportFile: true,
    downloadTableCsv: true,
    EXPORT_FETCH_ALL_MAX_ROWS: true,
    exportableColumns: true,
    fetchAllExportRows: true,
    makeExportCsvHandler: true,
    matrixToCsv: true,
    resolveExportColumns: true,
    resolveExportCsv: true,
    rowsToCsv: true,
    viewFromGroupedEntries: true,
  },
  "@adapttable/core/grouping": {
    createIncrementalView: true,
    aggregate: true,
    AGGREGATE_SUPPRESSED: true,
    aggregationModel: true,
    computedAggregateKeys: true,
    declaredAggregates: true,
    parseGroupAggregateOverrides: true,
    resolveAggregatable: true,
    resolveAggregatableColumns: true,
    resolveEffectiveAggregation: true,
    restoreAggregationDefaults: true,
    serializeAggregationDerivedKey: true,
  },
  "@adapttable/core/locale": {
    resolveLabels: true,
  },
} as const;

/**
 * Names v5 renamed, by the entry that exported them: the new name in the same
 * entry, or the entry and name that serve it now.
 */
export const V5_RENAMES: Readonly<
  Record<
    string,
    Readonly<
      Record<string, string | { readonly to: string; readonly name: string }>
    >
  >
> = {
  "@adapttable/angular": {
    DEFAULT_SHORTCUTS: {
      to: "@adapttable/angular/adapter",
      name: "DEFAULT_SHORTCUTS",
    },
    featureStateKey: {
      to: "@adapttable/angular/adapter",
      name: "featureStateKey",
    },
    slotRender: { to: "@adapttable/angular/adapter", name: "slotRender" },
    DirtyCellsOptions: "DirtyCellsInjectOptions",
    CellEditingOptions: "CellEditingInjectOptions",
    GridFocusOptions: "GridFocusInjectOptions",
    injectRowSelection: "injectSelection",
    RowSelectionOptions: "SelectionInjectOptions",
    injectTableEditHistory: "injectEditHistory",
  },
  "@adapttable/angular-aria/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/angular-aria/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-cdk/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/angular-cdk/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-material/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/angular-material/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-unstyled/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/angular-unstyled/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular/features": {
    EditingLifecycleExtras: "EditingOptions",
    SelectionOptions: "SelectionFeatureOptions",
  },
  "@adapttable/angular/formula": {
    FORMULA_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/ant-design-vue/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/core": {
    AggregateFn: "AggregateName",
    computed: "computedColumn",
    FIND_URL_WRITE_DEBOUNCE_MS: "URL_WRITE_DEBOUNCE_MS",
    URL_SLICE_WRITE_DEBOUNCE_MS: "URL_WRITE_DEBOUNCE_MS",
  },
  "@adapttable/core/binding": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/core/editing": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/core/engine": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/core/export": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/core/grouping": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/core/query": {
    AggregateFn: "AggregateName",
  },
  "@adapttable/element-plus/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/naive-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/ng-bootstrap/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/ng-bootstrap/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/ng-zorro/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/ng-zorro/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/ngx-bootstrap/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/ngx-bootstrap/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/nuxt-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/quasar/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/react": {
    CHECKLIST_ITEM_HEIGHT: {
      to: "@adapttable/react/adapter",
      name: "CHECKLIST_ITEM_HEIGHT",
    },
    CHECKLIST_LIST_HEIGHT: {
      to: "@adapttable/react/adapter",
      name: "CHECKLIST_LIST_HEIGHT",
    },
    CHECKLIST_VIRTUALIZE_AT: {
      to: "@adapttable/react/adapter",
      name: "CHECKLIST_VIRTUALIZE_AT",
    },
    DEFAULT_SHORTCUTS: {
      to: "@adapttable/react/adapter",
      name: "DEFAULT_SHORTCUTS",
    },
    DELETE_ROW_ACTION_KEY: {
      to: "@adapttable/react/adapter",
      name: "DELETE_ROW_ACTION_KEY",
    },
    DUPLICATE_ROW_ACTION_KEY: {
      to: "@adapttable/react/adapter",
      name: "DUPLICATE_ROW_ACTION_KEY",
    },
    edgePinStyle: { to: "@adapttable/react/adapter", name: "edgePinStyle" },
    EMPTY_ROW_PIN_STATE: {
      to: "@adapttable/react/adapter",
      name: "EMPTY_ROW_PIN_STATE",
    },
    filterDefForColumn: {
      to: "@adapttable/react/adapter",
      name: "filterDefForColumn",
    },
    filterOpLabel: { to: "@adapttable/react/adapter", name: "filterOpLabel" },
    filterTreeChipLabel: {
      to: "@adapttable/react/adapter",
      name: "filterTreeChipLabel",
    },
    isDeclarativeFilters: {
      to: "@adapttable/react/adapter",
      name: "isDeclarativeFilters",
    },
    parseBooleanChoice: {
      to: "@adapttable/react/adapter",
      name: "parseBooleanChoice",
    },
    partitionPinnedRows: {
      to: "@adapttable/react/adapter",
      name: "partitionPinnedRows",
    },
    PIN_BOTTOM_ACTION_KEY: {
      to: "@adapttable/react/adapter",
      name: "PIN_BOTTOM_ACTION_KEY",
    },
    PIN_TOP_ACTION_KEY: {
      to: "@adapttable/react/adapter",
      name: "PIN_TOP_ACTION_KEY",
    },
    PIN_Z: { to: "@adapttable/react/adapter", name: "PIN_Z" },
    pinnedCellStyle: {
      to: "@adapttable/react/adapter",
      name: "pinnedCellStyle",
    },
    scalarFilterText: {
      to: "@adapttable/react/adapter",
      name: "scalarFilterText",
    },
    UNPIN_ROW_ACTION_KEY: {
      to: "@adapttable/react/adapter",
      name: "UNPIN_ROW_ACTION_KEY",
    },
    withKitEnvironment: {
      to: "@adapttable/react/adapter",
      name: "withKitEnvironment",
    },
    computed: "computedColumn",
    Density: "TableDensity",
    FIND_URL_WRITE_DEBOUNCE_MS: "URL_WRITE_DEBOUNCE_MS",
    TableFeatureMountContext: "FeatureMountContext",
  },
  "@adapttable/react/adapter": {
    AggregateFn: "AggregateName",
    Density: "TableDensity",
    EditableCellActivateControlProps: "EditableCellActivateProps",
    FIND_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/react",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
    TableFeatureMountContext: "FeatureMountContext",
  },
  "@adapttable/react/features": {
    Density: "TableDensity",
    TableFeatureMountContext: "FeatureMountContext",
  },
  "@adapttable/react/formula": {
    FORMULA_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/react",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/react/pdf": {
    TableFeatureMountContext: "FeatureMountContext",
  },
  "@adapttable/react/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/react",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/react/xlsx": {
    TableFeatureMountContext: "FeatureMountContext",
  },
  "@adapttable/reka-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/shadcn-vue/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/spartan/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/spartan/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/taiga-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/taiga-ui/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/vue": {
    DELETE_ROW_ACTION_KEY: {
      to: "@adapttable/vue/adapter",
      name: "DELETE_ROW_ACTION_KEY",
    },
    DUPLICATE_ROW_ACTION_KEY: {
      to: "@adapttable/vue/adapter",
      name: "DUPLICATE_ROW_ACTION_KEY",
    },
    EMPTY_ROW_PIN_STATE: {
      to: "@adapttable/vue/adapter",
      name: "EMPTY_ROW_PIN_STATE",
    },
    partitionPinnedRows: {
      to: "@adapttable/vue/adapter",
      name: "partitionPinnedRows",
    },
    PIN_BOTTOM_ACTION_KEY: {
      to: "@adapttable/vue/adapter",
      name: "PIN_BOTTOM_ACTION_KEY",
    },
    PIN_TOP_ACTION_KEY: {
      to: "@adapttable/vue/adapter",
      name: "PIN_TOP_ACTION_KEY",
    },
    UNPIN_ROW_ACTION_KEY: {
      to: "@adapttable/vue/adapter",
      name: "UNPIN_ROW_ACTION_KEY",
    },
    createTableEngine: {
      to: "@adapttable/core/engine",
      name: "createTableEngine",
    },
    computed: "computedColumn",
    Density: "TableDensity",
    DENSITY_URL_WRITE_DEBOUNCE_MS: "URL_WRITE_DEBOUNCE_MS",
    LAYOUT_URL_WRITE_DEBOUNCE_MS: "URL_WRITE_DEBOUNCE_MS",
    LazyChildrenVueOptions: "UseLazyChildrenOptions",
    BatchEditStoreOptions: "UseBatchEditingOptions",
    CellEditSessionOptions: "UseCellEditingOptions",
    CellSaveStoreOptions: "UseCellSaveStateOptions",
    RowEditStoreOptions: "UseRowEditingOptions",
    DirtyCellsOptions: "UseDirtyCellsOptions",
    EditHistoryControllerOptions: "UseEditHistoryOptions",
    EditValidationStoreOptions: "UseEditValidationOptions",
  },
  "@adapttable/vue-headless-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue-unstyled/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue/features": {
    EditingLifecycleExtras: "EditingOptions",
    VueSelectionOptions: "SelectionFeatureOptions",
  },
  "@adapttable/vuetify/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
};

export const CORE_V5_MOVES: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(
    Object.entries(CORE_V5_GROUPS).map(([entry, group]) => [
      entry,
      Object.keys(group),
    ])
  );
