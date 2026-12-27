import { isRecord } from "@adapttable/core/binding";

import type { WriteProposal } from "./types";

/**
 * The rows an approval request enumerated, kept only where they are
 * addressable.
 *
 * A proposal without a `rowKey` is not a row anyone can decide about, and
 * passing it on as one would put a control in front of the reader that
 * settles nothing.
 */
export function proposalsOf(
  payload: unknown
): readonly WriteProposal[] | undefined {
  if (!isRecord(payload)) return undefined;
  const proposals = payload.proposals;
  if (!Array.isArray(proposals)) return undefined;
  const rows = proposals.flatMap((entry): WriteProposal[] => {
    if (!isRecord(entry) || typeof entry.rowKey !== "string") return [];
    return [
      {
        rowKey: entry.rowKey,
        ...(typeof entry.column === "string" ? { column: entry.column } : {}),
        ...("before" in entry ? { before: entry.before } : {}),
        ...("after" in entry ? { after: entry.after } : {}),
      },
    ];
  });
  return rows.length > 0 ? rows : undefined;
}
