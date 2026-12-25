import {
  type NestedTableDefaults,
  type NestedTableParent,
} from "@adapttable/core";
import {
  nestedTableDefaults,
  nestedTableLabel,
} from "@adapttable/core/binding";
import { Fragment, h, type VNodeChild } from "vue";
/** The defaults a nested table takes as props. Its view lives in memory. */
export type NestedTableProps = Omit<NestedTableDefaults, "urlSync">;
export interface NestedTable {
  readonly label?: string;
  readonly table: (defaults: NestedTableProps) => VNodeChild;
}
export type NestedTableFor<TRow> = (row: TRow) => NestedTable | undefined;
/** Mount the host's kit table with neutral defaults and an accessible region. @public */
export function nestedTableDetail<TRow>(options: {
  readonly nestedTable?: NestedTableFor<TRow>;
  readonly renderRowDetail?: (row: TRow) => VNodeChild;
  readonly parent?: NestedTableParent;
}): ((row: TRow) => VNodeChild) | undefined {
  let render = options.renderRowDetail;
  if (options.nestedTable)
    render = (row) => {
      const nested = options.nestedTable?.(row);
      if (!nested)
        return h(Fragment, null, [options.renderRowDetail?.(row) ?? null]);
      const label = nestedTableLabel(nested.label);
      const { searchable, density, labels, tableLabel } = nestedTableDefaults(
        label,
        options.parent
      );
      return h(
        "section",
        { "data-adapttable-part": "nested-table", "aria-label": label },
        [nested.table({ searchable, density, labels, tableLabel })]
      );
    };
  return render;
}
export type { NestedTableDefaults, NestedTableParent } from "@adapttable/core";
