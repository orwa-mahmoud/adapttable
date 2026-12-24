/** What the kit's `rowActions()` draws a row's actions with. */
import type { RowActionParts } from "@adapttable/angular";

import { AdaptRowActionsMenu } from "./rowActionsMenu";

/**
 * The menu.
 *
 * @internal
 */
export const ROW_ACTION_PARTS: RowActionParts = {
  menu: AdaptRowActionsMenu,
};
