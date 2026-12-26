/**
 * Where the table runtime sits: over the finished table, below every provider
 * that reads it. A table fills it only when a feature reads the runtime.
 */
import { featureStateKey, rowSlotKey } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import type { DataTableShellResult } from "../useDataTableShell";
import type { ShellLive } from "./liveStage";
import type { ChromeExtraSlotProps } from "./slotKeys";

/** The finished chrome and props, and the table drawn from them. */
export interface TableRuntimeProps<TRow> {
  readonly chrome: TableChrome<TRow>;
  readonly props: ChromeExtraSlotProps<TRow>["props"];
  readonly children: ReactNode;
}

/** One runtime for any row type. */
export type TableRuntimeDraw = <TRow>(
  props: TableRuntimeProps<TRow>
) => ReactNode;

/** The runtime over the table. */
export const TABLE_RUNTIME = /* @__PURE__ */ rowSlotKey<TableRuntimeDraw>(
  "table-runtime",
  { single: true }
);

/** The controls the live stages ran, over the table drawn with them. */
export interface LiveRuntimeProps<TRow> {
  readonly shell: DataTableShellResult<TRow>;
  readonly live: ShellLive<TRow>;
  readonly children: ReactNode;
}

/** Adds the live controls to the runtime, published by the runtime itself. */
export const LIVE_RUNTIME_STATE =
  /* @__PURE__ */ featureStateKey<
    <TRow>(props: LiveRuntimeProps<TRow>) => ReactNode
  >("live-runtime");
