/** What the kit's `rowActions()` draws a row's actions with. */
import type { RowActionParts } from "@adapttable/angular";

import { AdaptRowActionHint } from "./rowActionHint";
import { AdaptRowActionsMenu } from "./rowActionsMenu";

/**
 * The menu, and why an action is blocked.
 *
 * @internal
 */
export const ROW_ACTION_PARTS: RowActionParts = {
  menu: AdaptRowActionsMenu,
  hint: AdaptRowActionHint,
};
