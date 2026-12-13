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

/** Every seventh invoice is a credit note, so its balance is negative. */
const CREDIT_EVERY = 7;

/** An invoice's balance as a raw number, negative for a credit note. */
export function pagerBalance(row: HostInvoice, index: number): number {
  return index % CREDIT_EVERY === 0 ? -row.amount : row.amount;
}

/** The balance column's key and caption. */
export const PAGER_BALANCE = { key: "balance", header: "Balance" } as const;

/** Each invoice's balance, by id. */
export const PAGER_BALANCES: ReadonlyMap<string, number> = new Map(
  PAGER_INVOICES.map((row, index) => [row.id, pagerBalance(row, index)])
);

/** Width of each pinned column under `?pin=wide`, in px. */
export const PAGER_WIDE_PIN_WIDTH = 420;

/**
 * The column layout the page's URL asks for: `?pin=wide` pins the number to
 * the start and the balance to the end, each wide enough that a narrow box
 * cannot hold both.
 */
export function pagerColumnLayout(search: string):
  | {
      pinned: Record<string, "start" | "end">;
      widths: Record<string, number>;
    }
  | undefined {
  if (new URLSearchParams(search).get("pin") !== "wide") return undefined;
  return {
    pinned: { number: "start", [PAGER_BALANCE.key]: "end" },
    widths: {
      number: PAGER_WIDE_PIN_WIDTH,
      [PAGER_BALANCE.key]: PAGER_WIDE_PIN_WIDTH,
    },
  };
}

/** The writing direction the page's URL asks for: `?dir=rtl`, else ltr. */
export function pagerDirection(search: string): "ltr" | "rtl" {
  return new URLSearchParams(search).get("dir") === "rtl" ? "rtl" : "ltr";
}
