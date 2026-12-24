import type { FeatureSlotKey, RowActionControl } from "@adapttable/vue";
import { featureSlotKey, type RowActionsLayout } from "@adapttable/vue/adapter";

import type { DataTableClassNames } from "./types";

/** What the native row actions draw with. */
export interface RowActionsControlProps<TRow> {
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly classNames: DataTableClassNames;
}

/** A lightweight channel; only rowActions() or rowPinning() loads its native menu. */
export const ROW_ACTIONS_CONTROL = featureSlotKey<
  RowActionsControlProps<unknown>
>("vue-unstyled-row-actions-control", { single: true });

export function rowActionsControlKey<TRow>(): FeatureSlotKey<
  RowActionsControlProps<TRow>
> {
  return ROW_ACTIONS_CONTROL;
}
