import { createAdapterRowActionsFeature } from "@adapttable/react/adapter";

import { RowActionButtons } from "./components/RowActionButtons";

export type { RowMutationHandlers } from "@adapttable/react/features";

/**
 * Host row actions, plus add, duplicate and delete when their handlers exist,
 * drawn with Mantine's buttons and menu.
 *
 * @public
 */
export const rowActions =
  /* @__PURE__ */ createAdapterRowActionsFeature(RowActionButtons);
