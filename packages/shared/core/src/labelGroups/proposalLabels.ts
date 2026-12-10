/**
 * The strings an approval review draws. The assistant and base label groups
 * spread them, so a review resolves its labels without either group.
 */
import type { TableLabels } from "../types";

/** The approve and reject words of a proposal. */
export const DECISION_LABELS: Pick<
  Required<TableLabels>,
  "approveProposal" | "rejectProposal"
> = {
  approveProposal: "Approve",
  rejectProposal: "Reject",
};

/** The strings an approval review draws for one proposed change. */
export const PROPOSAL_LABELS: Pick<
  Required<TableLabels>,
  | "proposalChange"
  | "proposalValueUnavailable"
  | "proposalSummary"
  | "proposalTally"
  | "reviewAllProposals"
  | "approveAllProposals"
  | "approveRemainingProposals"
  | "rejectAllProposals"
  | "rejectRemainingProposals"
> = {
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  proposalValueUnavailable: "Unavailable",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 proposed change"
        : `${String(changes)} proposed changes`;
    if (rows <= 1) return left;
    return `${left} across ${String(rows)} rows`;
  },
  proposalTally: ({ pending, approved, rejected }) =>
    `${String(approved)} approved · ${String(rejected)} rejected · ${String(pending)} left`,
  reviewAllProposals: (count) => `Review all ${String(count)} changes`,
  approveAllProposals: "Approve all",
  approveRemainingProposals: "Approve remaining",
  rejectAllProposals: "Reject all",
  rejectRemainingProposals: "Reject remaining",
};
