/**
 * Composed options whose callbacks outlast one features array.
 *
 * A host that computes its features declares new closures each time the array
 * is made. The state behind them (an open draft, the undo history, the open
 * branches) belongs to the table, so it is keyed on these functions instead.
 */
import { untracked } from "@angular/core";

import { sameFields } from "./sameFields";

type Options = Readonly<Record<string, unknown>>;
type Call = (...args: unknown[]) => unknown;

/** What the table's editing, grid, tree and export state is made with. */
const LASTING = [
  "onCellEdit",
  "onRowEdit",
  "onBatchEdit",
  "onDirtyChange",
  "onEditStart",
  "onEditCancel",
  "onEditCommit",
  "onEditRollback",
  "onEditError",
  "onValidationFail",
  "onCellPaste",
  "onCellFill",
  "onLoadChildren",
  "onExpandedIdsChange",
  "validateRow",
  "applyEdit",
  "formatEditError",
  "getCellSpan",
  "getChildren",
  "getParentId",
  "hasChildren",
  "rowEditIcons",
  "exportCsv",
] as const;

/**
 * The options with each lasting entry the same value while it stays declared:
 * a function that calls the one declared last, or a record with equal fields.
 *
 * A function that reads a row is followed by the computations that call it.
 * An event handler is not, so an effect that reports to the host does not
 * report again because the host declared its handler again.
 *
 * @param options - The composed options.
 * @param live - Reads the options as they are now.
 * @param held - The entries of the last call, kept by the table.
 * @returns The options to make state with.
 */
export function lastingOptions(
  options: Options,
  live: () => Options,
  held: Map<string, unknown>
): Options {
  const lasting: Record<string, unknown> = { ...options };
  for (const name of LASTING) {
    const declared = options[name];
    const before = held.get(name);
    let kept = declared;
    if (typeof declared === "function") {
      const read = name.startsWith("on") ? () => untracked(live) : live;
      kept =
        typeof before === "function"
          ? before
          : (...args: unknown[]) =>
              (read()[name] as Call | undefined)?.(...args);
    } else if (
      typeof declared === "object" &&
      declared !== null &&
      typeof before === "object" &&
      before !== null &&
      sameFields(before, declared)
    ) {
      kept = before;
    }
    held.set(name, kept);
    lasting[name] = kept;
  }
  return lasting;
}
