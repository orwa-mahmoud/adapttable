/**
 * Development notices for a feature written by hand that turns something on
 * and brings only part of the code it runs on.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
} from "@adapttable/angular";
import {
  type AssemblyFns,
  devWarn,
  FILTERS_CONTROL,
  missingFeature,
  STATUS_BAR,
} from "@adapttable/core/binding";

type CodeName = keyof typeof FEATURE_IMPLEMENTATIONS;

/** An option, and the code the table draws it with. */
const OPTIONS: readonly (readonly [
  option: string,
  code: CodeName,
  factory?: string,
])[] = [
  ["filters", "filtersView"],
  ["headerFilters", "filtersView"],
  ["resizableColumns", "columnLayout"],
  ["densityChooser", "density"],
  ["fullscreen", "fullscreen"],
  ["renderRowDetail", "rowDetailModel", "rowDetail"],
  ["nestedTable", "rowDetailModel"],
];

/**
 * Code that needs something to run it over the table, and what does.
 * `withFeatureImplementation` brings both.
 */
const MODELS: readonly (readonly [code: CodeName, model: CodeName])[] = [
  ["tree", "treeModel"],
  ["grouping", "groupingModel"],
  ["groupingPanel", "groupingPanelModel"],
  ["rowReorder", "rowReorderModel"],
  ["rowPinning", "rowPinningModel"],
  ["editing", "editingView"],
  ["exportCsv", "tableExport"],
];

/** Say that code filed by hand does not run. */
function warnFiledByHand(code: CodeName): void {
  devWarn(
    `a feature files FEATURE_IMPLEMENTATIONS.${code} by hand, so the table does not run it. File it with withFeatureImplementation().`
  );
}

/**
 * Warn once for each part the composed features leave out.
 *
 * @param features - The composed features.
 * @param options - Their merged options.
 */
export function warnMissingCode(
  features: readonly AdaptTableFeature[],
  options: Readonly<Record<string, unknown>>
): void {
  const brought = (name: CodeName): boolean =>
    features.some(
      (feature) =>
        feature.implementations?.[FEATURE_IMPLEMENTATIONS[name].id] !==
        undefined
    );
  for (const [option, code, factory = option] of OPTIONS) {
    if (options[option] && !brought(code)) {
      devWarn(
        `a feature sets "${option}" and brings no code to draw it. Compose ${factory}() from the kit, or set it with feature(id, { ${option} }).`
      );
    }
  }
  if (!brought("groupedHeader")) warnUndrawnGroups(options);
  if (!brought("selectionCheckbox")) warnUndrawnSelection(options);
  for (const [code, model] of MODELS) {
    if (brought(code) && !brought(model)) warnFiledByHand(code);
  }
  const fills = (slot: { readonly id: string }): boolean =>
    features.some((feature) =>
      feature.renders?.some((render) => render.slot.id === slot.id)
    );
  if (fills(STATUS_BAR) && !brought("statusStrip"))
    devWarn(
      "a feature fills the status strip and brings no figures or notices to draw in it. Extend statusBar() or selectionStats() from the kit's `/status-bar` or `/selection-stats` entry."
    );
  if (options.filters && brought("filtersView") && !fills(FILTERS_CONTROL))
    devWarn(() =>
      missingFeature({
        feature: "filters",
        entry: "/filters",
        uses: { filters: options.filters },
      })
    );
  warnWithoutWiring(features);
}

/** Name the header planner that no feature draws the rows of. */
function warnUndrawnGroups(options: Readonly<Record<string, unknown>>): void {
  const assembly = options.assembly as Partial<AssemblyFns> | undefined;
  devWarn(() =>
    missingFeature({
      feature: "columnGroups",
      entry: "/column-groups",
      uses: { groupedHeaderPlan: assembly?.groupedHeaderPlan },
    })
  );
}

/** Name the selection options that no kit feature draws a checkbox for. */
function warnUndrawnSelection(
  options: Readonly<Record<string, unknown>>
): void {
  const { bulkActions, selectable, selectedIds, defaultSelectedIds } = options;
  devWarn(() =>
    Array.isArray(bulkActions)
      ? missingFeature({
          feature: "bulkActions",
          entry: "/bulk-actions",
          uses: { bulkActions, selectedIds },
        })
      : missingFeature({
          feature: "selection",
          entry: "/selection",
          uses: { selectable, selectedIds, defaultSelectedIds },
        })
  );
}

/** Name the code filed without what joins it to the table. */
function warnWithoutWiring(features: readonly AdaptTableFeature[]): void {
  const find = featureImplementation(
    features,
    FEATURE_IMPLEMENTATIONS.findInTable
  );
  if (find && !find.wiring) warnFiledByHand("findInTable");
  const history = featureImplementation(
    features,
    FEATURE_IMPLEMENTATIONS.editHistory
  );
  if (history && !history.wiring) warnFiledByHand("editHistory");
}
