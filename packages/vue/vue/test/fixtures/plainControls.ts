import type { TableChromeSlots } from "../../src/layout/tableChrome";

/** The controls every table needs, drawing nothing: for tests of what is around the rows. */
export const noControls = <TRow>(): TableChromeSlots<TRow> => ({
  SortButton: () => null,
  SelectionCheckbox: () => null,
});
