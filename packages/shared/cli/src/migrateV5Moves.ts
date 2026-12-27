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
    collectChecklistValues: true,
    contextMenuCopyTarget: true,
    contextMenuItems: true,
    createGroupingPanelController: true,
    createRowReorderController: true,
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
    HEADER_FILTER_SESSION_ATTR: true,
    isDeclarativeFilters: true,
    isEmptyFilterValue: true,
    isRowMovePending: true,
    MAX_LIMIT: true,
    nestedTableDefaults: true,
    offersAllMatching: true,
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
    resolveCommitValue: true,
    resolveContextTarget: true,
    rowIsDirty: true,
    rowPinningControl: true,
    rowReorderRowAttributes: true,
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
  "@adapttable/core/query": {
    PARAM_SORT_BY: true,
    PARAM_SORT_DIR: true,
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
 * The Angular binding's entry that serves the editing options type; the kits'
 * `/editing` entries take it from there and do not export it.
 */
const ANGULAR_EDITING_OPTIONS = {
  to: "@adapttable/angular/features",
  name: "EditingOptions",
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
  "@adapttable/ai": {
    aggregationsFor: { to: "@adapttable/ai/runtime", name: "aggregationsFor" },
    applyAggregations: {
      to: "@adapttable/ai/runtime",
      name: "applyAggregations",
    },
    resolveApproval: { to: "@adapttable/ai/runtime", name: "resolveApproval" },
    sharedApproval: { to: "@adapttable/ai/runtime", name: "sharedApproval" },
    assertAlwaysAllow: {
      to: "@adapttable/ai/runtime",
      name: "assertAlwaysAllow",
    },
    closeTransaction: {
      to: "@adapttable/ai/runtime",
      name: "closeTransaction",
    },
    mayAlwaysAllow: { to: "@adapttable/ai/runtime", name: "mayAlwaysAllow" },
    openTransaction: { to: "@adapttable/ai/runtime", name: "openTransaction" },
    recordDecision: { to: "@adapttable/ai/runtime", name: "recordDecision" },
    settleDecisions: { to: "@adapttable/ai/runtime", name: "settleDecisions" },
    assertUniqueSuggestions: {
      to: "@adapttable/ai/runtime",
      name: "assertUniqueSuggestions",
    },
    eligibleSuggestions: {
      to: "@adapttable/ai/runtime",
      name: "eligibleSuggestions",
    },
    receiptsFromResults: {
      to: "@adapttable/ai/runtime",
      name: "receiptsFromResults",
    },
    turnStatus: { to: "@adapttable/ai/runtime", name: "turnStatus" },
    isUndoBlock: { to: "@adapttable/ai/runtime", name: "isUndoBlock" },
    planUndo: { to: "@adapttable/ai/runtime", name: "planUndo" },
    runUndo: { to: "@adapttable/ai/runtime", name: "runUndo" },
    undoBlocked: { to: "@adapttable/ai/runtime", name: "undoBlocked" },
    contractFingerprint: {
      to: "@adapttable/ai/runtime",
      name: "contractFingerprint",
    },
    displayProposals: {
      to: "@adapttable/ai/runtime",
      name: "displayProposals",
    },
    tableActionCapabilities: {
      to: "@adapttable/ai/runtime",
      name: "tableActionCapabilities",
    },
    tableActionSignature: {
      to: "@adapttable/ai/runtime",
      name: "tableActionSignature",
    },
    openAiToolNameMap: {
      to: "@adapttable/ai/runtime",
      name: "openAiToolNameMap",
    },
    DEFAULT_COMPACT_TOKENS: {
      to: "@adapttable/ai/runtime",
      name: "DEFAULT_COMPACT_TOKENS",
    },
    rowProvenance: { to: "@adapttable/ai/runtime", name: "rowProvenance" },
    familyOf: { to: "@adapttable/ai/runtime", name: "familyOf" },
    MAX_FAMILY_GUIDES: {
      to: "@adapttable/ai/runtime",
      name: "MAX_FAMILY_GUIDES",
    },
    DEFAULT_CACHE_GUIDES: {
      to: "@adapttable/ai/runtime",
      name: "DEFAULT_CACHE_GUIDES",
    },
    DEFAULT_CACHE_VERSIONS: {
      to: "@adapttable/ai/runtime",
      name: "DEFAULT_CACHE_VERSIONS",
    },
    agentFiltersFromDefs: {
      to: "@adapttable/ai/runtime",
      name: "agentFiltersFromDefs",
    },
    guideOf: { to: "@adapttable/ai/runtime", name: "guideOf" },
    summaryOf: { to: "@adapttable/ai/runtime", name: "summaryOf" },
    createStreamReply: {
      to: "@adapttable/ai/runtime",
      name: "createStreamReply",
    },
    MAX_STREAM_EVENTS: {
      to: "@adapttable/ai/runtime",
      name: "MAX_STREAM_EVENTS",
    },
    parseStreamRecord: {
      to: "@adapttable/ai/runtime",
      name: "parseStreamRecord",
    },
    splitRecords: { to: "@adapttable/ai/runtime", name: "splitRecords" },
    agentColumnsFromNeutral: {
      to: "@adapttable/ai/runtime",
      name: "agentColumnsFromNeutral",
    },
    monotonicRevision: {
      to: "@adapttable/ai/runtime",
      name: "monotonicRevision",
    },
    observationFromNeutral: {
      to: "@adapttable/ai/runtime",
      name: "observationFromNeutral",
    },
    readRowsFromNeutral: {
      to: "@adapttable/ai/runtime",
      name: "readRowsFromNeutral",
    },
    resolveRowFromNeutral: {
      to: "@adapttable/ai/runtime",
      name: "resolveRowFromNeutral",
    },
    enabledKeys: { to: "@adapttable/ai/runtime", name: "enabledKeys" },
    agentPagination: { to: "@adapttable/ai/runtime", name: "agentPagination" },
    pageRefusal: { to: "@adapttable/ai/runtime", name: "pageRefusal" },
    pageSizeRefusal: { to: "@adapttable/ai/runtime", name: "pageSizeRefusal" },
    alwaysAllowFor: { to: "@adapttable/ai/runtime", name: "alwaysAllowFor" },
    bindLiveSession: { to: "@adapttable/ai/runtime", name: "bindLiveSession" },
    capabilityKind: { to: "@adapttable/ai/runtime", name: "capabilityKind" },
    createRevisionCounter: {
      to: "@adapttable/ai/runtime",
      name: "createRevisionCounter",
    },
    exclusionKey: { to: "@adapttable/ai/runtime", name: "exclusionKey" },
    perItemRefusal: { to: "@adapttable/ai/runtime", name: "perItemRefusal" },
    readerResolver: { to: "@adapttable/ai/runtime", name: "readerResolver" },
    viewInputsFromRuntime: {
      to: "@adapttable/ai/runtime",
      name: "viewInputsFromRuntime",
    },
    viewRevisionStamp: {
      to: "@adapttable/ai/runtime",
      name: "viewRevisionStamp",
    },
    validateSchema: { to: "@adapttable/ai/runtime", name: "validateSchema" },
  },
  "@adapttable/angular": {
    filterOptionsFor: "injectFilterOptions",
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
  "@adapttable/angular/adapter": {
    RowDetailOptions: "RowDetailInjectOptions",
    EditableCellEditorCtrl: "LabeledEditableCellEditorCtrl",
  },
  "@adapttable/angular-aria/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/angular-aria/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-cdk/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/angular-cdk/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-material/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/angular-material/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular-unstyled/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/angular-unstyled/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/angular/features": {
    SelectionStatsOptions: {
      to: "@adapttable/core",
      name: "SelectionStatsOptions",
    },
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
  "@adapttable/ant-design-vue/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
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
    primitiveText: "columnPathText",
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
  "@adapttable/element-plus/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/element-plus/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/naive-ui/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/naive-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/ng-bootstrap/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/ng-bootstrap/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/ng-zorro/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/ng-zorro/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/ngx-bootstrap/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/ngx-bootstrap/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/nuxt-ui/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/nuxt-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/quasar/batch-editing": {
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
    flattenReactColumnTree: "flattenColumns",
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
  "@adapttable/reka-ui/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/reka-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/shadcn-vue/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/shadcn-vue/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/spartan/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/spartan/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/taiga-ui/editing": {
    EditingLifecycleExtras: ANGULAR_EDITING_OPTIONS,
  },
  "@adapttable/taiga-ui/pivot": {
    PIVOT_URL_WRITE_DEBOUNCE_MS: {
      to: "@adapttable/angular",
      name: "URL_WRITE_DEBOUNCE_MS",
    },
  },
  "@adapttable/vue": {
    primitiveText: "columnPathText",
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
  "@adapttable/vue-headless-ui/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue-headless-ui/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue-unstyled/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue-unstyled/editing": {
    EditingLifecycleExtras: "EditingOptions",
  },
  "@adapttable/vue/features": {
    SelectionStatsOptions: {
      to: "@adapttable/core",
      name: "SelectionStatsOptions",
    },
    EditingLifecycleExtras: "EditingOptions",
    VueSelectionOptions: "SelectionFeatureOptions",
  },
  "@adapttable/vuetify/batch-editing": {
    EditingLifecycleExtras: "EditingOptions",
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
