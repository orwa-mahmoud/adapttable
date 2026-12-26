/**
 * The figures and notices the status strip prints.
 *
 * `statusBar()` and `selectionStats()` carry {@link statusFigures} in their
 * patch. A table that composes neither draws no strip and never reaches it.
 */
import type { StatusBarChromeProps } from "@adapttable/core/binding";
import { toValue, type VNodeChild } from "vue";

import type { FeatureMountContext } from "../features/tableFeature";
import type { TableParts } from "../shell/tableParts";
import { FEATURE_NOTICES, SELECTION_STATS_MODEL } from "./contracts";

/** What of a table the strip reads. */
export type StatusFiguresInput<TRow> = Pick<
  FeatureMountContext<TRow>,
  "bodyRows" | "options" | "selection" | "source" | "state" | "table"
>;

/**
 * What the strip is drawn with, read as it is drawn.
 *
 * @param table - The table's own state.
 * @param className - The strip's class.
 */
export function statusFigures<TRow>(
  {
    bodyRows,
    options,
    selection,
    source,
    state,
    table,
  }: StatusFiguresInput<TRow>,
  className: string | undefined
): Omit<StatusBarChromeProps<VNodeChild>, "slots"> {
  const { page, limit, total } = source.value;
  return {
    enabled: options.value.statusBar === true,
    shown: bodyRows?.value.length ?? 0,
    page,
    limit,
    total,
    selected: selection?.value?.allMatching.value
      ? total
      : (selection?.value?.selectedIds.value.size ?? 0),
    stats: state.get(SELECTION_STATS_MODEL).value ?? null,
    notices: state.get(FEATURE_NOTICES).value?.value,
    labels: table.labels.value,
    locale: toValue(options.value.locale),
    className,
  };
}

/** The option a feature with a status strip sets: what fills the strip. */
export const STATUS_FIGURES_OPTION = {
  statusFigures,
} as const satisfies TableParts;
