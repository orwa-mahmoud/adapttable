/** What a kit's table component hands the binding's shell. */
import type { ColumnLayoutState, ConfirmHandler } from "@adapttable/core";
import {
  type KitEnvironment,
  type TableDensity,
  withKitEnvironment,
} from "@adapttable/core/binding";

import type { DataTableProps } from "../tableAdapterContracts";

/** The table component's own events. @public */
export interface TableModelEmit {
  (event: "update:columnLayout", layout: ColumnLayoutState): void;
  (event: "update:density", density: TableDensity): void;
}

/** A table component's props as the options of its shell. @public */
export interface KitTableOptions<TRow, TFooter> extends Omit<
  DataTableProps<TRow>,
  "footer"
> {
  /** The host's footer slot. */
  readonly footer: TFooter;
  readonly onColumnLayoutChange: (layout: ColumnLayoutState) => void;
}

/**
 * A table's options from its component's props: the UI library's direction,
 * language and density where the host names none, the kit's confirmation, and
 * the component's `v-model` events beside the host's callbacks.
 *
 * @param props - The component's props.
 * @param own - The footer the host's slot gives, the kit's confirmation, what
 *   the UI library is set to and the component's `emit`.
 * @returns The options for `useDataTableShell`.
 *
 * @public
 */
export function kitTableOptions<TRow, TFooter>(
  props: DataTableProps<TRow>,
  own: {
    readonly footer: TFooter;
    readonly confirm: ConfirmHandler;
    readonly environment: KitEnvironment;
    readonly emit: TableModelEmit;
  }
): KitTableOptions<TRow, TFooter> {
  return withKitEnvironment(
    {
      ...props,
      footer: own.footer,
      confirm: props.confirm ?? own.confirm,
      onDensityChange: (density: TableDensity) => {
        props.onDensityChange?.(density);
        own.emit("update:density", density);
      },
      onColumnLayoutChange: (layout: ColumnLayoutState) => {
        own.emit("update:columnLayout", layout);
      },
    },
    own.environment
  );
}
