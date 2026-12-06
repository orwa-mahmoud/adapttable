/**
 * Kit `/features` barrels removed in v4. React kits forwarded the headless
 * binding barrel, so the whole specifier moves. Vue and Angular barrels
 * re-exported each factory from the subpath that owns it.
 *
 * Each export name is written once. A kit selects the names it shipped, in
 * its original order, and the subpath each name used. A token that starts
 * with `@` is another package's specifier, unchanged.
 */
export const KIT_FEATURE_BARREL_REDIRECTS: Readonly<Record<string, string>> = {
  "@adapttable/antd/features": "@adapttable/react/features",
  "@adapttable/base-ui/features": "@adapttable/react/features",
  "@adapttable/chakra/features": "@adapttable/react/features",
  "@adapttable/mantine/features": "@adapttable/react/features",
  "@adapttable/mui/features": "@adapttable/react/features",
  "@adapttable/radix/features": "@adapttable/react/features",
  "@adapttable/shadcn/features": "@adapttable/react/features",
  "@adapttable/unstyled/features": "@adapttable/react/features",
};

/** Every feature export a kit barrel routed, in a stable order. */
const FEATURE_EXPORTS = {
  agentApproval: true,
  tableAssistant: true,
  batchEditing: true,
  bulkActions: true,
  cellNavigation: true,
  cellSpan: true,
  collapsibleColumnGroups: true,
  columnLayoutFamily: true,
  columnMenu: true,
  columnSelectionCheckbox: true,
  commandPalette: true,
  contextMenu: true,
  densityChooser: true,
  dirtyIndicators: true,
  editHistory: true,
  editing: true,
  editingFamily: true,
  rowEditing: true,
  undoRedoButtons: true,
  exportCsv: true,
  exportPdf: true,
  exportXlsx: true,
  extraRows: true,
  filteringFamily: true,
  filters: true,
  filterTypes: true,
  findInTable: true,
  fitColumns: true,
  fullscreen: true,
  grouping: true,
  groupingPanel: true,
  headerFilters: true,
  multiSort: true,
  nestedTable: true,
  pinnedSummaryRows: true,
  print: true,
  resizableColumns: true,
  rowActions: true,
  RowActionsFeatureOptions: true,
  rowAppearance: true,
  rowDetail: true,
  rowPinning: true,
  rowReorder: true,
  savedViews: true,
  selection: true,
  selectionStats: true,
  sidePanel: true,
  statusBar: true,
  tree: true,
  virtualize: true,
  ColumnMenuSlotProps: true,
  GroupingExtras: true,
  ExportPdfOptions: true,
  ExportXlsxOptions: true,
  AgentApprovalProps: true,
  TableAssistantProps: true,
  TableAssistant: true,
  AgentApproval: true,
  BatchEditingState: true,
  BatchRowEdit: true,
  EditingLifecycleExtras: true,
  ElementBatchEditBar: true,
  CellEdit: true,
  GridCell: true,
  CellRange: true,
  CellNavigationOptions: true,
  ColumnResizeHandleOptions: true,
  ColumnResizeHandleProps: true,
  ElementEditableCell: true,
  ElementRowEditActions: true,
  CellEditHandler: true,
  RowEditingState: true,
  TableEditingOptions: true,
  RowEditIcons: true,
  ChecklistFilter: true,
  FilterField: true,
  FilterTreeBuilder: true,
  booleanFilterWidget: true,
  checklistFilterWidget: true,
  multiSelectFilterWidget: true,
  rangeFilterWidget: true,
  selectFilterWidget: true,
  textFilterWidget: true,
  FilterDef: true,
  FilterOption: true,
  FilterTypeSpec: true,
  AdapterFiltersFeature: true,
  FilterWidget: true,
  ChecklistFilterProps: true,
  FilterFieldOptions: true,
  FilterTreeBuilderProps: true,
  FiltersOptions: true,
  filtersWith: true,
  GroupCollapseOptions: true,
  GroupNode: true,
  GroupSort: true,
  useGroupCollapse: true,
  useGroupCollapseUrlState: true,
  useGroupPaging: true,
  StaticGroupingExtras: true,
  GroupingPanelProps: true,
  FilterHeaderControl: true,
  FilterHeaderRow: true,
  FilterHeaderControlOptions: true,
  FilterHeaderControlProps: true,
  FilterHeaderRowProps: true,
  ElementHeaderFilter: true,
  NestedTable: true,
  NestedTableFor: true,
  RowExpansionOptions: true,
  TableRowDetail: true,
  useRowExpansion: true,
  nestedTableDetail: true,
  RowReorderHandler: true,
  RowReorderOptions: true,
  useRowReorder: true,
  CellSpanAppearance: true,
  CellSpanRequest: true,
  ConfirmHandler: true,
  ConfirmRequest: true,
  ExtraRowKind: true,
  GetCellSpan: true,
  GetCellSpanArgs: true,
  PinnedRows: true,
  PinnedSummaryEntry: true,
  RowAction: true,
  RowHeight: true,
  RowMutationHandlers: true,
  RowPinSide: true,
  RowPinState: true,
  RowStyle: true,
  ExtraEntry: true,
  ExtraRow: true,
  RowAppearanceOptions: true,
  RowPinningFeatureOptions: true,
  DataTableClassNames: true,
  SavedView: true,
  SavedViewsStore: true,
  UseSavedViewsOptions: true,
  SavedViewsPanelProps: true,
  SavedViewsPanel: true,
  TableTree: true,
  TreeExpansionOptions: true,
  useLazyChildren: true,
  useTreeExpansion: true,
  TreeFeatureOptions: true,
  VirtualizeOptions: true,
  NaiveBatchEditBar: true,
  NaiveEditableCell: true,
  NaiveRowEditActions: true,
  NaiveFilterField: true,
  NaiveHeaderFilter: true,
  NuxtBatchEditBar: true,
  NuxtEditableCell: true,
  NuxtRowEditActions: true,
  NuxtFilterField: true,
  NuxtHeaderFilter: true,
  QuasarBatchEditBar: true,
  QuasarEditableCell: true,
  QuasarRowEditActions: true,
  QuasarFilterField: true,
  FindBar: true,
  FindBarProps: true,
  QuasarHeaderFilter: true,
  SelectionStats: true,
  BatchEditBar: true,
  GridFocusState: true,
  EditableCell: true,
  RowEditActions: true,
  HeaderFilter: true,
  BasicFilterFieldProps: true,
  BasicFilterField: true,
  FilterChipsProps: true,
  FilterChips: true,
  FilterPanelProps: true,
  FilterPanel: true,
  FilterTree: true,
  HeaderFilterProps: true,
  NativeBatchEditBar: true,
  NativeEditableCell: true,
  NativeRowEditActions: true,
  NativeFilterField: true,
  NativeHeaderFilter: true,
  BatchEditBarProps: true,
  VuetifyBatchEditBar: true,
  VuetifyEditableCell: true,
  VuetifyRowEditActions: true,
  VuetifyFilterField: true,
  VuetifyHeaderFilter: true,
} as const;

const FEATURE_EXPORT_ORDER = Object.keys(FEATURE_EXPORTS);

interface FeaturePlan {
  readonly indexes: string;
  readonly subpaths: string;
}

/** Nine Angular kits shipped this same export list and the same subpaths. */
const ANGULAR_FEATURE_PLAN: FeaturePlan = {
  indexes:
    "0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49",
  subpaths:
    "assistant assistant batch-editing bulk-actions cell-navigation cell-span column-groups column-layout column-menu column-selection command-palette context-menu density editing editing editing editing editing editing export export export extra-rows filtering filters filters find-in-table fit-columns fullscreen grouping grouping-panel header-filters multi-sort nested-table pinned-summary-rows print resizable-columns row-actions row-actions row-appearance row-detail row-pinning row-reorder saved-views selection selection-stats side-panel status-bar tree virtualize",
};

const FEATURE_KIT_ORDER = [
  "angular-aria",
  "angular-cdk",
  "angular-unstyled",
  "element-plus",
  "angular-material",
  "naive-ui",
  "ng-bootstrap",
  "ng-zorro",
  "ngx-bootstrap",
  "nuxt-ui",
  "quasar",
  "reka-ui",
  "shadcn-vue",
  "spartan",
  "taiga-ui",
  "vue-unstyled",
  "vuetify",
] as const;

const FEATURE_KIT_PLANS: Readonly<Record<string, FeaturePlan>> = {
  "angular-aria": ANGULAR_FEATURE_PLAN,
  "angular-cdk": ANGULAR_FEATURE_PLAN,
  "angular-unstyled": ANGULAR_FEATURE_PLAN,
  "element-plus": {
    indexes:
      "3 8 10 11 19 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 2 61 62 63 64 65 4 9 7 66 67 6 27 32 36 12 68 69 70 71 72 73 13 14 15 17 18 16 23 74 75 76 77 78 79 80 81 82 83 84 85 86 87 88 89 90 91 25 92 24 26 28 93 94 95 96 97 98 99 29 100 30 101 102 103 104 105 106 31 107 108 109 110 111 112 33 40 113 114 115 42 37 41 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 39 135 136 137 138 139 140 43 47 45 141 142 143 144 145 48 49 146",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout columns columns columns columns columns columns density editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-reorder row-reorder row-reorder row-reorder row-actions row-pinning rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows cell-span extra-rows pinned-summary-rows row-appearance saved-views saved-views saved-views preset saved-views saved-views saved-views status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
  "angular-material": ANGULAR_FEATURE_PLAN,
  "naive-ui": {
    indexes:
      "3 8 10 11 19 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 2 147 62 63 64 65 4 9 5 6 7 12 148 149 70 71 72 73 13 14 15 17 18 16 22 23 74 150 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 26 27 28 93 94 95 96 97 98 99 29 100 30 101 102 151 103 104 105 31 32 34 36 37 39 107 108 109 110 111 112 33 40 41 113 114 115 42 135 136 137 138 139 140 43 47 45 141 142 143 144 145 48 49 146",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-span column-groups column-layout density editing editing editing editing editing editing editing editing editing editing editing editing extra-rows filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fit-columns fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters multi-sort pinned-summary-rows resizable-columns row-actions row-appearance row-detail row-detail row-detail row-detail row-detail row-detail nested-table row-detail row-pinning row-reorder row-reorder row-reorder row-reorder renderers saved-views saved-views preset saved-views saved-views saved-views status-bar selection-stats tree tree tree tree tree tree virtualize virtualize",
  },
  "ng-bootstrap": ANGULAR_FEATURE_PLAN,
  "ng-zorro": ANGULAR_FEATURE_PLAN,
  "ngx-bootstrap": ANGULAR_FEATURE_PLAN,
  "nuxt-ui": {
    indexes:
      "3 8 10 11 58 59 60 19 35 46 50 51 52 53 54 55 56 57 1 0 2 62 63 64 65 4 7 66 67 6 27 32 36 12 152 153 154 70 71 72 73 13 14 15 17 18 16 23 74 155 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 26 28 93 94 95 96 97 98 99 29 100 30 101 102 156 103 104 105 31 107 108 109 110 111 112 33 40 113 114 115 42 37 41 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 39 136 137 138 135 139 140 43 47 45 141 142 143 144 145 48 49 146",
    subpaths:
      "bulk-actions column-menu command-palette context-menu editing editing editing export print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout columns columns column-groups fit-columns multi-sort resizable-columns density editing editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail nested-table row-detail row-reorder row-reorder row-reorder row-reorder row-actions row-pinning rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows cell-span extra-rows pinned-summary-rows row-appearance saved-views saved-views preset saved-views saved-views saved-views saved-views status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
  quasar: {
    indexes:
      "3 8 10 11 19 20 21 99 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 2 157 62 63 64 65 4 9 5 6 7 12 158 159 70 71 72 73 13 14 15 17 18 16 22 23 74 160 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 161 162 26 27 28 93 94 95 96 97 98 29 100 30 101 102 163 103 104 105 31 32 34 36 37 133 39 107 108 109 110 111 112 33 40 134 41 113 114 115 42 136 137 138 135 139 140 43 45 164 47 141 142 143 144 145 48 146 49",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export export-pdf export-xlsx grouping print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-span column-groups column-layout density editing editing editing editing editing editing editing editing editing editing editing editing extra-rows filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table find-in-table find-in-table fit-columns fullscreen grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters multi-sort pinned-summary-rows resizable-columns row-actions row-appearance row-appearance row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-pinning row-pinning row-reorder row-reorder row-reorder row-reorder saved-views saved-views preset saved-views saved-views saved-views saved-views status-bar status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
  "reka-ui": {
    indexes:
      "3 8 10 11 19 20 21 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 165 2 9 62 63 166 64 65 4 7 66 67 6 27 32 36 12 167 168 70 71 72 73 13 14 15 17 18 16 23 74 75 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 26 28 93 94 95 96 97 98 99 29 100 30 101 102 169 103 104 105 31 107 108 109 110 111 112 33 40 113 114 115 42 37 41 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 39 135 136 137 138 139 140 43 45 164 47 141 142 143 144 145 48 49 146",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export export-pdf export-xlsx print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout columns columns column-groups fit-columns multi-sort resizable-columns density editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-reorder row-reorder row-reorder row-reorder row-actions row-pinning rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows cell-span extra-rows pinned-summary-rows row-appearance saved-views saved-views saved-views saved-views saved-views saved-views saved-views status-bar status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
  "shadcn-vue": {
    indexes:
      "3 8 10 11 19 20 21 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 165 2 62 63 64 65 4 9 7 66 67 6 27 32 36 12 167 168 70 71 72 73 13 14 15 17 18 16 23 170 171 74 172 173 75 174 175 176 77 78 79 80 81 82 83 84 85 86 87 88 90 25 91 92 24 26 28 93 94 95 96 97 98 99 29 100 30 101 102 177 169 103 105 31 107 108 109 110 111 112 33 40 113 114 115 42 37 41 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 39 136 137 138 135 139 140 43 47 45 141 142 143 144 145 48 49 146",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export export-pdf export-xlsx print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout columns columns column-groups fit-columns multi-sort resizable-columns density editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-reorder row-reorder row-reorder row-reorder row-actions row-pinning rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows row-pinning cell-span extra-rows pinned-summary-rows row-appearance saved-views saved-views saved-views saved-views saved-views saved-views saved-views status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
  spartan: ANGULAR_FEATURE_PLAN,
  "taiga-ui": ANGULAR_FEATURE_PLAN,
  "vue-unstyled": {
    indexes:
      "3 10 11 19 20 21 8 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 2 178 62 63 64 65 4 9 7 66 67 6 27 32 36 12 179 180 70 71 72 73 13 14 15 17 18 16 23 74 181 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 26 28 93 94 95 96 97 98 99 29 100 30 101 102 182 103 104 105 31 107 108 109 110 111 112 33 40 113 114 115 42 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 37 39 41 135 136 137 138 139 140 43 47 45 141 142 143 144 145 48 49 146 183",
    subpaths:
      "bulk-actions command-palette context-menu export export-pdf export-xlsx column-menu print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout @adapttable/vue/adapter @adapttable/vue/adapter column-groups fit-columns multi-sort resizable-columns density editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-detail row-reorder row-reorder row-reorder row-reorder @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue @adapttable/vue/adapter @adapttable/vue/adapter @adapttable/vue/features @adapttable/vue/features cell-span extra-rows pinned-summary-rows row-actions row-appearance row-pinning saved-views saved-views saved-views saved-views saved-views saved-views saved-views status-bar status-bar tree tree tree tree tree tree virtualize virtualize @adapttable/vue/adapter",
  },
  vuetify: {
    indexes:
      "3 8 10 11 19 99 35 46 50 51 52 53 54 55 56 57 1 0 58 59 60 2 184 62 63 64 65 4 9 7 66 67 6 27 32 36 12 70 71 72 73 185 186 13 14 15 17 18 16 23 74 187 76 77 78 79 80 81 82 83 84 85 86 87 88 90 91 25 92 24 26 28 93 94 95 96 97 98 29 100 30 101 102 188 103 104 105 31 107 108 109 110 111 112 33 40 113 114 115 42 37 41 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 5 22 34 39 135 136 137 138 139 140 43 47 45 141 142 143 144 145 48 146 49",
    subpaths:
      "bulk-actions column-menu command-palette context-menu export grouping print side-panel column-menu grouping export-pdf export-xlsx assistant assistant assistant assistant assistant assistant editing editing editing editing editing cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation cell-navigation column-layout columns columns column-groups fit-columns multi-sort resizable-columns density editing editing editing editing editing editing editing editing editing editing editing editing filtering filters filters filters filters filters filters filters filters filters preset filters filters filters filters filters filters filters filters filters filters find-in-table fullscreen grouping grouping grouping grouping grouping grouping grouping grouping-panel grouping-panel header-filters header-filters header-filters header-filters header-filters header-filters header-filters row-detail row-detail row-detail row-detail row-detail row-detail nested-table row-detail row-reorder row-reorder row-reorder row-reorder row-actions row-pinning rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows rows cell-span extra-rows pinned-summary-rows row-appearance saved-views saved-views saved-views preset saved-views saved-views saved-views status-bar status-bar tree tree tree tree tree tree virtualize virtualize",
  },
};

/** Builds one kit’s feature routes; used by tests for validation branches. */
export function buildFeatureRoutesFromPlan(
  pkg: string,
  plan: FeaturePlan
): Record<string, string> {
  return featureRoutes(pkg, plan);
}

/** Resolves a kit’s plan; exported so validation errors stay covered. */
export function requireFeatureKitPlan(
  kit: string,
  plan: FeaturePlan | undefined
): FeaturePlan {
  if (plan === undefined) {
    throw new Error(`missing feature plan for ${kit}`);
  }
  return plan;
}

function featureRoutes(pkg: string, plan: FeaturePlan): Record<string, string> {
  const indexes = plan.indexes.split(" ");
  const subpaths = plan.subpaths.split(" ");
  if (indexes.length !== subpaths.length) {
    throw new Error(
      `${pkg} feature routes have ${indexes.length} names and ${subpaths.length} subpaths`
    );
  }
  const routes: Record<string, string> = {};
  for (let i = 0; i < indexes.length; i++) {
    const name = FEATURE_EXPORT_ORDER[Number(indexes[i])];
    const subpath = subpaths[i];
    if (name === undefined || subpath === undefined || subpath === "") {
      throw new Error(`${pkg} feature route ${i} is incomplete`);
    }
    routes[name] = subpath.startsWith("@")
      ? subpath
      : `@adapttable/${pkg}/${subpath}`;
  }
  return routes;
}

export const KIT_FEATURE_BARREL_ROUTES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = Object.fromEntries(
  FEATURE_KIT_ORDER.map((kit) => [
    `@adapttable/${kit}/features`,
    featureRoutes(kit, requireFeatureKitPlan(kit, FEATURE_KIT_PLANS[kit])),
  ])
);
