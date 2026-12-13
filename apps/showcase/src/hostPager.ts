/**
 * The pager pages, the same in every framework: a paged table that leaves its
 * own pager out, and the kit's pager drawn by the page below it, fed through
 * the table's link.
 */
import { HOST_INVOICES, type HostInvoice } from "./hostControls";

/** Rows per page, so the invoices span whole pages and a short last one. */
export const PAGER_PAGE_SIZE = 10;

/** Ten whole pages and a last page of five. */
export const PAGER_INVOICES: readonly HostInvoice[] = HOST_INVOICES.slice(
  0,
  PAGER_PAGE_SIZE * 10 + 5
);

/** The URL namespace the table writes its page and page size under. */
export const PAGER_URL_KEY = "pager";

/** The columns each page shows, by key. */
export const PAGER_COLUMN_KEYS = ["number", "customer", "status"] as const;
