/**
 * Column sizing to content, loaded when a table first asks for it.
 *
 * The column menu carries core's sizer itself. A table without the menu
 * loads it through `autoSizeOnDemand` the first time a column is sized.
 */
import { devWarn } from "@adapttable/core/binding";

import type { ColumnAutoSizer } from "../useDataTable";

let sizer: Promise<ColumnAutoSizer | undefined> | undefined;

/**
 * A column sizer that loads core's on first use and sizes once it is there.
 * It answers 0: the widths are set a moment later.
 */
export const autoSizeOnDemand: ColumnAutoSizer = (root, keys, setWidth) => {
  sizer ??= import("./autoSizeLoader")
    .then((loaded) => loaded.autoSizeColumns)
    .catch((error: unknown) => {
      const detail =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      devWarn(
        `Column sizing did not load. Reload the page to try again.\n${detail}`
      );
      return undefined;
    });
  void sizer.then((size) => size?.(root, keys, setWidth));
  return 0;
};
