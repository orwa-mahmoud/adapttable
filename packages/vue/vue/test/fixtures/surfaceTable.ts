/**
 * A whole table for binding tests: the binding's shell and surface with the
 * plainest drawing of every control, so a test reaches real feature mounts,
 * the custom layout body and the window.
 */
import {
  defineComponent,
  h,
  onBeforeUnmount,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";

import {
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
} from "../../src/layout/dataTableSurfaceChrome";
import type { DataTableProps } from "../../src/tableAdapterContracts";
import { useDataTableShell } from "../../src/useDataTableShell";
import { noControls } from "./plainControls";

/**
 * A component that mounts one table from `read`.
 *
 * @param read - The table's props, read on every render.
 * @returns The component.
 */
export function surfaceTable<TRow>(read: () => DataTableProps<TRow>) {
  return defineComponent({
    setup() {
      const shell = useDataTableShell<TRow>(read);
      const rootElement = shallowRef<HTMLElement | null>(null);
      const scrollElement = shallowRef<HTMLElement | null>(null);
      const surface = {
        rootElement: () => rootElement.value,
        scrollElement: () => scrollElement.value,
      };
      watch([rootElement, scrollElement], () => shell.setSurface(surface), {
        immediate: true,
        flush: "sync",
      });
      onBeforeUnmount(() => shell.setSurface(null));
      const slots: DataTableSurfaceSlots<TRow> = {
        Search: ({ attrs, label }) =>
          h("input", { ...attrs, "aria-label": label }),
        Select: ({ attrs, value }) => h("kit-select", attrs, value),
        Button: ({ attrs, content }): VNodeChild =>
          h("button", attrs, [content]),
        Loading: () => h("kit-loading"),
        Desktop: () =>
          h(
            "table",
            h(
              "tbody",
              shell.table.rows.value.map((row) => {
                const id = read().rowKey(row);
                return h("tr", { key: id, "data-row-id": id });
              })
            )
          ),
        controls: noControls(),
      };
      return () =>
        h(DataTableSurfaceChrome<TRow>, {
          model: shell,
          options: read(),
          slots,
          content: {},
          rootRef: (element: HTMLElement | null) => {
            rootElement.value = element;
          },
          scrollRef: (element: HTMLElement | null) => {
            scrollElement.value = element;
          },
        });
    },
  });
}
