/** The code `editHistory()` brings to the table. */
import { asBatchGesture } from "@adapttable/core/editing";

import type { EditHistoryImplementation } from "../featureImplementations";
import { injectEditHistory } from "./editHistory";
import { EDIT_HISTORY_WIRING } from "./editHistoryWiring";

/**
 * Edit history's undo stack and batch recording, filed by `editHistory()`.
 *
 * @public
 */
export const EDIT_HISTORY_IMPLEMENTATION: EditHistoryImplementation = {
  inject: injectEditHistory,
  batchGesture: asBatchGesture,
  wiring: EDIT_HISTORY_WIRING,
};
