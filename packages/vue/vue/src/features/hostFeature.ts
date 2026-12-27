/** A host's own feature, on the same surface as the built-in ones. */
import type { FeaturePatch, NoCall } from "@adapttable/core/binding";

import { ROW_SELECTION_OPTION } from "../selection/selectionFeature";
import { SELECTING_OPTIONS } from "./missingCode";
import type { RowTypedFeature, TableFeature } from "./tableFeature";

/**
 * The patch, with the code its options run on. A table loads that code from
 * the features it composes, so an option set without its factory brings it.
 */
function withOptionCode<TRow>(patch: FeaturePatch<TRow>): FeaturePatch<TRow> {
  return SELECTING_OPTIONS.some((option) => patch[option] !== undefined)
    ? { ...ROW_SELECTION_OPTION, ...patch }
    : patch;
}

/** The row is the table's own when the feature is written inside it. @public */
export function feature<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function feature<TRow>(
  id: string,
  patch?: FeaturePatch<TRow>,
  setup?: TableFeature<TRow>["setup"]
): TableFeature<TRow>;
export function feature<TRow>(
  id: string,
  patch?: FeaturePatch<TRow>,
  setup?: TableFeature<TRow>["setup"]
): TableFeature<TRow> {
  // Read each time the table asks, so a reactive patch stays live.
  return { id, apply: patch && (() => withOptionCode(patch)), setup };
}
