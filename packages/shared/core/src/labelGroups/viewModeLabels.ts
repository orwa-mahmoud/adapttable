/**
 * The strings the `views` feature names its built-in modes with.
 */
import type { TableLabels } from "../types";

/**
 * The strings the `views` feature names its built-in modes with. They reach a
 * table only through that feature.
 *
 * @public
 */
export const VIEW_MODE_LABELS: Pick<
  Required<TableLabels>,
  "viewModeTable" | "viewModeCards"
> = {
  viewModeTable: "Table",
  viewModeCards: "Cards",
};
