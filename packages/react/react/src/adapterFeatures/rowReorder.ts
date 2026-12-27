import type { RowReorderOptions } from "@adapttable/core";
import { createElement } from "react";

import { extendFeature, slotRender } from "../features/providers";
import { rowReorder as coreRowReorder } from "../features/row-reorder";
import {
  ROW_REORDER_ANNOUNCER,
  ROW_REORDER_BUTTONS,
  ROW_REORDER_HANDLE,
} from "../features/slotKeys";
import type { RowTypedFactory, TableFeature } from "../features/tableFeature";
import type { RowReorderHandler } from "../rows/rowReorder";
import {
  RowReorderAnnouncer,
  type RowReorderButtonsProps,
  type RowReorderHandleProps,
} from "../rows/RowReorderHandle";
import type { AdapterFeatureComponent } from "./component";

/**
 * Kit renderers for pointer and keyboard row reordering.
 *
 * @public
 */
export interface AdapterRowReorderComponents {
  /** Desktop drag handle. */
  readonly RowReorderHandle: AdapterFeatureComponent<
    RowReorderHandleProps<unknown>
  >;
  /** Mobile move-up and move-down controls. */
  readonly RowReorderButtons: AdapterFeatureComponent<
    RowReorderButtonsProps<unknown>
  >;
}

/**
 * A row-reorder factory bound to one kit's controls.
 *
 * @public
 */
export type AdapterRowReorderFeature = <TRow>(
  onRowReorder: RowReorderHandler<TRow>,
  options?: RowReorderOptions<TRow>
) => TableFeature<TRow>;

/**
 * Bind core's reorder state machine to kit-owned pointer and keyboard controls.
 *
 * @public
 */
export function createAdapterRowReorderFeature(
  components: AdapterRowReorderComponents
): RowTypedFactory<AdapterRowReorderFeature> {
  const renders = [
    slotRender(ROW_REORDER_HANDLE, (props) =>
      createElement(components.RowReorderHandle, props)
    ),
    slotRender(ROW_REORDER_BUTTONS, (props) =>
      createElement(components.RowReorderButtons, props)
    ),
    slotRender(ROW_REORDER_ANNOUNCER, (props) =>
      createElement(RowReorderAnnouncer, props)
    ),
  ];

  const rowReorder: AdapterRowReorderFeature = (onRowReorder, options) =>
    extendFeature(coreRowReorder(onRowReorder, options), renders);
  return rowReorder as RowTypedFactory<AdapterRowReorderFeature>;
}
