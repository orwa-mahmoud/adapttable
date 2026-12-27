/** Resize interaction ownership belongs to the feature's mounted Vue scope. */

import {
  columnResizeHandleProps,
  declaredColumnName,
  DESKTOP_RESIZE_HANDLE_STYLE,
} from "@adapttable/core/binding";
import type { FeatureMountContext } from "@adapttable/vue";
import { watch } from "vue";

import { toVueAttrs } from "../attrs";
import { COLUMN_RESIZE_MODEL } from "../layout/modelChannels";
import { useDrawnControls } from "../store";
export type {
  ColumnResizeHandleOptions,
  ColumnResizeHandleProps,
} from "@adapttable/core";
/** The neutral resize engine owns pointer mechanics; this scope revokes it. */
export function mountColumnResize<TRow>(
  context: FeatureMountContext<TRow>
): void {
  const drawn = useDrawnControls(context.active);
  watch(
    // A column that goes away in mid-drag is left alone by `setWidth`; new rows
    // and new columns leave the drag be.
    [context.active, drawn],
    ([, shown], _previous, onCleanup) => {
      if (!shown) {
        context.state.set(COLUMN_RESIZE_MODEL, undefined);
        return;
      }
      const controller = new AbortController();
      // Drawn before the table is on the page, the handles answer nothing yet.
      if (!context.active.value) controller.abort();
      onCleanup(() => controller.abort());
      const setWidth = (column: string, width: number): void => {
        if (controller.signal.aborted || !context.active.value) return;
        const present = context.table.allColumns.value.some(
          (item) => item.key === column
        );
        if (present) context.table.layout.value.setWidth(column, width);
      };
      const columnName = (key: string): string => {
        const column = context.table.columns.value.find(
          (item) => item.key === key
        );
        return column ? declaredColumnName(column) : key;
      };
      context.state.set(COLUMN_RESIZE_MODEL, {
        attrs: (key, label) =>
          toVueAttrs({
            ...columnResizeHandleProps(key, setWidth, label, {
              signal: controller.signal,
              announce: {
                column: columnName(key),
                labels: context.table.labels.value,
                say: context.table.announce,
              },
            }),
            "data-adapttable-part": "resize-handle",
            style: DESKTOP_RESIZE_HANDLE_STYLE,
          }),
      });
    },
    { immediate: true, flush: "sync" }
  );
}
