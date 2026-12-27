/** How many pages "Page 2 of 28" names. */
import type { PaginationControl } from "@adapttable/core/binding";

/**
 * Every page the rows fill. A cursor source that counts its rows can still
 * open only the pages it holds a token for: those are `totalPages`, which the
 * page buttons offer.
 *
 * @param control - The paging a pager draws.
 * @returns The pages in all; at least `totalPages`.
 *
 * @public
 */
export function pagesInAll({
  limit,
  total = 0,
  totalPages,
}: Pick<PaginationControl, "limit" | "total" | "totalPages">): number {
  return Math.max(totalPages, Math.ceil(total / Math.max(limit, 1)));
}
