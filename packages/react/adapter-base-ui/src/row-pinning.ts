import { createAdapterRowPinningFeature } from "@adapttable/react/adapter";

import { RowActionButtons } from "./components/RowActionButtons";

/**
 * Let rows be pinned to the top or bottom, from actions drawn with Base UI's
 * buttons and menu.
 *
 * @public
 */
export const rowPinning =
  /* @__PURE__ */ createAdapterRowPinningFeature(RowActionButtons);
