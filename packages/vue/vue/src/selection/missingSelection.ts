/**
 * The row selection of a table whose features turn it on and leave its code
 * out, as a feature object written by hand does. The code is asked for on
 * demand, so a table without selection still loads none of it.
 */
import { devWarn } from "@adapttable/core/binding";
import { type ShallowRef, shallowRef, watch } from "vue";

import type { useRowSelection } from "./selection";

type SelectionModel = typeof useRowSelection;

/** Loaded once, for every table of the document. */
const loaded = shallowRef<SelectionModel>();
let request: Promise<void> | undefined;

function loadSelection(): void {
  request ??= import("./selectionFeature").then(
    ({ ROW_SELECTION_OPTION }) => {
      loaded.value = ROW_SELECTION_OPTION.rowSelectionModel;
    },
    (error: unknown) => {
      devWarn(
        "The row selection did not load, so rows cannot be selected. Reload the page to try again.",
        error
      );
    }
  );
}

/**
 * Load the row selection when a table needs it and no feature brought it. A
 * server draws the rows without it.
 *
 * @param missing - Whether rows can be selected and no code came for it.
 * @returns The selection's code, once it is there.
 */
export function useMissingSelection(
  missing: () => boolean
): Readonly<ShallowRef<SelectionModel | undefined>> {
  watch(
    missing,
    (needed) => {
      if (needed && typeof document !== "undefined") loadSelection();
    },
    { immediate: true }
  );
  return loaded;
}
