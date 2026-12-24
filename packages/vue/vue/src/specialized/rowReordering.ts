/**
 * How a table's rows draw while they can be reordered: the marks of the
 * lifted row and of the row under it, the drop targets and the kit's handle.
 *
 * It is published with the reorder model, so a table that composes no
 * reordering never loads it.
 */
import {
  type FeatureStateKey,
  rowPositions,
  rowReorderDropCellStyle,
} from "@adapttable/core/binding";
import { computed, type CSSProperties, normalizeStyle } from "vue";

import { type Attrs, mergeVueAttrs } from "../attrs";
import { pairedStateKey } from "../featureState";
import { renderFeatureSlot } from "../features/tableFeature";
import type { RowPartInput } from "../layout/modelChannels";
import type { TableRowModel } from "../layout/tableModels";
import { keptByRow } from "../rows/keptByRow";
import {
  type RowReordering,
  rowReorderControlKey,
  rowReorderingKey,
  rowReorderStateKey,
} from "./contracts";
import type { VueRowReorderModel } from "./rowReorder";

/**
 * The drop line for the cells of the row under a dragged one. It sits on the
 * cell because a cell with a background covers its row's.
 */
function cellLine(rowAttrs: Attrs): ((attrs: Attrs) => Attrs) | undefined {
  const line = rowReorderDropCellStyle(
    rowAttrs["data-drop"] as Parameters<typeof rowReorderDropCellStyle>[0]
  );
  if (!line) return undefined;
  return (attrs) => {
    const own = normalizeStyle(attrs.style) as CSSProperties | undefined;
    const boxShadow = [line.boxShadow, own?.boxShadow]
      .filter(Boolean)
      .join(", ");
    return { ...attrs, style: { ...own, boxShadow } };
  };
}

function createRowReordering<TRow>(
  input: RowPartInput<TRow>
): RowReordering<TRow> {
  const { state, table, visibleRows, rowFills } = input;
  const published = state.get(rowReorderStateKey<TRow>());
  const positions = computed(() =>
    rowPositions(visibleRows().map(table.rowKey), (key) => key)
  );
  const indexOf = (rowId: string): number => positions.value.find(rowId) ?? -1;
  // A drag reports each row it passes; only the rows it marks change.
  const modelFor = keptByRow((row: TableRowModel<TRow>) =>
    computed<VueRowReorderModel<TRow> | undefined>((previous) => {
      const next = published.value;
      return previous && next?.drawsRowAs?.(previous, row.key, indexOf(row.key))
        ? previous
        : next;
    })
  );
  return {
    decorate: (source, row) => {
      const model = modelFor(source).value;
      if (!model) return row;
      const localIndex = indexOf(row.key);
      const windowStart = table.windowStart.value;
      const attrs = model.rowAttrs(row.key, localIndex, row.row, windowStart);
      return {
        ...row,
        attrs: mergeVueAttrs(row.attrs, attrs),
        drawCell: cellLine(attrs),
        reorder: (mobile) =>
          renderFeatureSlot(rowReorderControlKey<TRow>(), rowFills(), {
            model,
            labels: table.labels.value,
            row: row.row,
            rowId: row.key,
            localIndex,
            windowStart: table.windowStart.value,
            rowCount: visibleRows().length,
            mobile,
          }),
      };
    },
  };
}

/**
 * The reorder model's channel. Publishing the model publishes what draws the
 * rows with it too, whether the binding's own feature or a host's does.
 */
export function rowReorderModelKey<TRow>(): FeatureStateKey<
  VueRowReorderModel<TRow>
> {
  return pairedStateKey(
    rowReorderStateKey<TRow>(),
    rowReorderingKey<TRow>(),
    createRowReordering
  );
}
