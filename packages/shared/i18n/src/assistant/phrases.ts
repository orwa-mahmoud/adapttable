import type { AssistantLocaleLabels } from "../halves";

/**
 * How many changes a proposal holds, and over how many rows when it is more
 * than one.
 *
 * @param one - One change.
 * @param many - Several, with `{c}` for their number.
 * @param across - The rows, with `{r}` for their number.
 */
export function proposalSummary(
  one: string,
  many: string,
  across: string
): AssistantLocaleLabels["proposalSummary"] {
  return ({ changes, rows }) => {
    const left = changes === 1 ? one : many.replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${across.replace("{r}", String(rows))}`;
  };
}

/**
 * One proposed change: its row and column, and the value before and after.
 *
 * @param arrow - Points from the old value to the new one as the language reads.
 */
export function proposalChange(
  arrow: "→" | "←"
): AssistantLocaleLabels["proposalChange"] {
  return ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} ${arrow} ${after ?? "—"}`;
  };
}

/**
 * The columns and values an action used, and the direction of a sort.
 *
 * @param descending - Names a descending order.
 * @param ascending - Names an ascending order.
 * @param setTo - One edited cell, where the language words it.
 */
export function receiptTerms(
  descending: string,
  ascending: string,
  setTo?: (column: string, value: string) => string
): AssistantLocaleLabels["assistantReceiptTerms"] {
  return ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map(({ column, value }) => {
        if (!column) return value;
        if (!value) return column;
        return setTo && kind === "edit"
          ? setTo(column, value)
          : `${column}: ${value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? descending : ascending}`;
  };
}
