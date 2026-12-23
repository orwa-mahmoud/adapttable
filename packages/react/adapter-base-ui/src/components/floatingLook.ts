import type { CSSProperties } from "react";

/** What floats over the page: the export progress and the assistant. */
export const FLOATING_SHADOW = "0 10px 30px rgb(0 0 0 / 18%)";

/** A list of entries, on top of the kit's popup surface. */
export const MENU_POPUP: CSSProperties = { minWidth: 160, padding: 4 };

/** An entry that destroys something. */
export const MENU_DANGER: CSSProperties = {
  color: "var(--adapttable-danger)",
};

/** The line between two groups of entries. */
export const MENU_SEPARATOR: CSSProperties = {
  height: 1,
  margin: "4px 0",
  background: "var(--adapttable-border)",
};
