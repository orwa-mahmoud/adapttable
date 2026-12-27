/** The table's accent colour, for every Base UI control inside it. */
import { isDangerColor } from "@adapttable/react/adapter";
import { createContext, useContext } from "react";

import type { BaseUiAccentColor } from "../types";

/** The accent the host chose with `accentColor`. */
export const AccentColor = /* @__PURE__ */ createContext<
  BaseUiAccentColor | undefined
>(undefined);

/** The table's accent colour, if the host chose one. */
export function useAccentColor(): BaseUiAccentColor | undefined {
  return useContext(AccentColor);
}

/** An action's colour as the stylesheet names it: red for a destructive one. */
export function actionColor(color: string | undefined): string | undefined {
  return isDangerColor(color) ? "red" : color;
}
