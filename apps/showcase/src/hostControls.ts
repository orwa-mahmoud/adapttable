/**
 * The invoices the host-controls pages draw, the same in every framework: a
 * status the page's own select filters, a team the Filters popover filters,
 * and a date and an amount the page's own sort control orders.
 */

/** One invoice. */
export interface HostInvoice {
  readonly id: string;
  readonly number: string;
  readonly customer: string;
  readonly status: string;
  readonly team: string;
  /** ISO date, `YYYY-MM-DD`. */
  readonly date: string;
  readonly amount: number;
}

/** A value a select offers, with its caption. */
export interface HostOption {
  readonly value: string;
  readonly label: string;
}

/** The statuses the page's own select offers. */
export const INVOICE_STATUSES: readonly HostOption[] = [
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "overdue", label: "Overdue" },
  { value: "draft", label: "Draft" },
];

/** The teams the Filters popover offers. */
export const INVOICE_TEAMS: readonly HostOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
];

const CUSTOMERS = [
  "Acme",
  "Globex",
  "Initech",
  "Umbrella",
  "Hooli",
  "Stark",
  "Wayne",
  "Tyrell",
];

/** How many invoices the pages draw: enough that only a window is drawn. */
export const INVOICE_COUNT = 2000;

/** The first invoice's date; later ones spread over the following year. */
const FIRST_DAY = Date.UTC(2025, 0, 1);
const DAY_MS = 86_400_000;
const DAYS_IN_YEAR = 365;

/** Deterministic invoices, so a test can name the rows it expects. */
export const HOST_INVOICES: readonly HostInvoice[] = Array.from(
  { length: INVOICE_COUNT },
  (_, index) => ({
    id: `inv-${String(index)}`,
    number: `INV-${String(index + 1).padStart(4, "0")}`,
    customer: `${CUSTOMERS[index % CUSTOMERS.length] ?? ""} ${String(index)}`,
    status: INVOICE_STATUSES[index % INVOICE_STATUSES.length]?.value ?? "",
    team: INVOICE_TEAMS[index % INVOICE_TEAMS.length]?.value ?? "",
    date: new Date(FIRST_DAY + ((index * 37) % DAYS_IN_YEAR) * DAY_MS)
      .toISOString()
      .slice(0, 10),
    amount: ((index * 7919) % 9000) + 100,
  })
);

/** The table's id, the one the assistant's session names. */
export const INVOICE_TABLE_ID = "invoices";

/** Items on one line of the host's list layout. */
export const LIST_ITEMS_PER_LINE = 3;

/** The scroll box's height, in px: the window draws only what fits in it. */
export const INVOICE_BOX_HEIGHT = 480;

/** What the assistant may read and sort; the agent options' `columns`. */
export const ASSISTANT_COLUMNS = {
  status: { type: "string" },
  date: { type: "string", sortable: true },
  amount: { type: "number", sortable: true },
} as const;

/** The part of an agent session a browser test drives. */
export interface HostControlsSession {
  execute(
    key: string,
    args: unknown,
    expectedRevision: number,
    idempotencyKey: string
  ): Promise<{ readonly ok: boolean }>;
  manifest(): { readonly viewRevision: number };
}

declare global {
  interface Window {
    /** The table's agent session, for a browser test to drive. */
    __hostControls?: HostControlsSession;
  }
}

/** The agent options' `bridge.attach`: puts the session on the window. */
export function exposeSession(session: HostControlsSession): void {
  window.__hostControls = session;
}

/** The sort directions the page's own direction buttons offer. */
export const SORT_DIRECTIONS = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
] as const;
