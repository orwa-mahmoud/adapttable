/** The size the table and its cards are drawn at. */
import type { TableDensity } from "@adapttable/react/adapter";
import { createContext, useContext } from "react";

/** The table `size` the host chose; absent, the density picks it. */
export const TableSize = /* @__PURE__ */ createContext<
  "sm" | "md" | "lg" | undefined
>(undefined);

/** The host's size, or the one its density picks. */
export function useTableSize(density: TableDensity): "sm" | "md" | "lg" {
  return useContext(TableSize) ?? (density === "compact" ? "sm" : "md");
}
