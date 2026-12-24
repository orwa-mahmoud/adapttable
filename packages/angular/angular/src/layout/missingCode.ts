/**
 * Development notices for a feature written by hand that turns something on
 * and brings only part of the code it runs on.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
} from "@adapttable/angular";
import { devWarn } from "@adapttable/core/binding";

type CodeName = keyof typeof FEATURE_IMPLEMENTATIONS;

/** An option, and the code the table draws it with. */
const OPTIONS: readonly (readonly [option: string, code: CodeName])[] = [
  ["filters", "filtersView"],
  ["headerFilters", "filtersView"],
];

/** A feature's own code, and what builds the table's state over it. */
const MODELS: readonly (readonly [code: CodeName, model: CodeName])[] = [
  ["tree", "treeModel"],
  ["grouping", "groupingModel"],
  ["groupingPanel", "groupingPanelModel"],
  ["rowReorder", "rowReorderModel"],
  ["rowPinning", "rowPinningModel"],
];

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
  for (const [option, code] of OPTIONS) {
    if (options[option] && !brought(code)) {
      devWarn(
        `a feature sets "${option}" and brings no code to draw it. Compose ${option}() from the kit, or set it with feature(id, { ${option} }).`
      );
    }
  }
  for (const [code, model] of MODELS) {
    if (brought(code) && !brought(model)) {
      devWarn(
        `a feature files FEATURE_IMPLEMENTATIONS.${code} without the state built over it, so the table does not run it. Start from the built-in ${code}() feature and replace its code with withFeatureImplementation().`
      );
    }
  }
}
