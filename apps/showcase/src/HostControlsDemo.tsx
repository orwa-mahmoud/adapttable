/**
 * Host-drawn controls and a custom layout: the page's own status select,
 * sort control, search box and mode buttons drive the table through its link,
 * and a list mode draws the invoices three to a line in a window.
 */
import "./hostControls.css";

import { tableAgent } from "@adapttable/ai-react";
import type { ColumnDef } from "@adapttable/react";
import {
  type CustomLayoutView,
  useFilter,
  useSearch,
  useSort,
  useTableLink,
  useViews,
  views,
} from "@adapttable/react/features";
import { DataTable } from "@adapttable/unstyled";
import { cards } from "@adapttable/unstyled/cards";
import { urlState } from "@adapttable/unstyled/url-state";
import { filters } from "@adapttable/unstyled/filters";
import { virtualize } from "@adapttable/unstyled/virtualize";
import { useMemo } from "react";

import {
  ASSISTANT_COLUMNS,
  exposeSession,
  HOST_INVOICES,
  type HostInvoice,
  INVOICE_BOX_HEIGHT,
  INVOICE_COUNT,
  INVOICE_STATUSES,
  INVOICE_TABLE_ID,
  INVOICE_TEAMS,
  LIST_ITEMS_PER_LINE,
  SORT_DIRECTIONS,
} from "./hostControls";

const COLUMNS: ColumnDef<HostInvoice>[] = [
  { key: "number", header: "Invoice" },
  { key: "customer" },
  { key: "status" },
  { key: "team" },
  { key: "date", sortable: true },
  { key: "amount", sortable: true },
];

const INVOICE_FILTERS = filters<HostInvoice>([
  {
    key: "status",
    type: "select",
    label: "Status",
    external: true,
    options: [...INVOICE_STATUSES],
  },
  { key: "team", type: "select", label: "Team", options: [...INVOICE_TEAMS] },
]);

function Item({
  view,
  row,
  index,
}: Readonly<{
  view: CustomLayoutView<HostInvoice>;
  row: HostInvoice;
  index: number;
}>) {
  return (
    <article className="host-controls__item" {...view.itemProps(row, index)}>
      <h3>{row.number}</h3>
      <span>{row.customer}</span>
      <span>
        {row.status} · {row.date}
      </span>
      <span>{view.cell(row, "amount")}</span>
    </article>
  );
}

function InvoiceList({
  view,
}: Readonly<{ view: CustomLayoutView<HostInvoice> }>) {
  const virtual = view.virtual;
  if (!virtual)
    return (
      <div {...view.containerProps} className="host-controls__line">
        {view.rows.map((row, index) => (
          <Item key={view.rowId(row)} view={view} row={row} index={index} />
        ))}
      </div>
    );
  return (
    <div {...view.containerProps}>
      <div style={{ height: virtual.before }} />
      {virtual.lines.map((line) => (
        <div
          key={line.key}
          className="host-controls__line"
          {...virtual.lineProps(line)}
        >
          {line.items.map(({ row, index }) => (
            <Item key={view.rowId(row)} view={view} row={row} index={index} />
          ))}
        </div>
      ))}
      <div style={{ height: virtual.after }} />
    </div>
  );
}

const LIST_VIEWS = views<HostInvoice>({
  modes: [
    {
      key: "list",
      label: "List",
      itemsPerLine: LIST_ITEMS_PER_LINE,
      render: (view) => <InvoiceList view={view} />,
    },
  ],
});

const VIRTUALIZE = virtualize();

/** The React host-controls page. */
export function HostControlsDemo() {
  const link = useTableLink<HostInvoice>();
  const status = useFilter(link, "status");
  const sort = useSort(link);
  const search = useSearch(link);
  const modes = useViews(link);
  const agent = useMemo(
    () =>
      tableAgent({
        tableId: INVOICE_TABLE_ID,
        writePolicy: "allow",
        approval: "never",
        columns: ASSISTANT_COLUMNS,
        bridge: { attach: exposeSession },
      }),
    []
  );

  return (
    <div className="host-controls">
      <header>
        <h1>Host-drawn controls</h1>
        <p>
          {INVOICE_COUNT.toLocaleString("en-US")} invoices. The status select,
          the sort, the search box and the mode buttons are the page&apos;s own
          controls, bound to the table; the list mode is the page&apos;s own
          layout.
        </p>
      </header>
      <main>
        <div className="host-controls__bar">
          <label>
            Status
            <select
              aria-label="Status"
              value={typeof status.value === "string" ? status.value : ""}
              onChange={(event) =>
                event.target.value === ""
                  ? status.clear()
                  : status.set(event.target.value)
              }
            >
              <option value="">Any</option>
              {status.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select
              aria-label="Sort by"
              value={sort.value ?? ""}
              onChange={(event) =>
                event.target.value === ""
                  ? sort.clear()
                  : sort.set(event.target.value, sort.direction)
              }
            >
              <option value="">None</option>
              {sort.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div
            className="host-controls__modes"
            role="group"
            aria-label="Direction"
          >
            {SORT_DIRECTIONS.map((direction) => (
              <button
                key={direction.value}
                type="button"
                disabled={sort.value === undefined}
                aria-pressed={sort.direction === direction.value}
                onClick={() => sort.set(sort.value, direction.value)}
              >
                {direction.label}
              </button>
            ))}
          </div>
          <label>
            Search
            <input
              type="search"
              aria-label="Search invoices"
              value={search.value}
              onChange={(event) => search.set(event.target.value)}
            />
          </label>
          <div className="host-controls__modes" role="group" aria-label="View">
            {modes.modes.map((mode) => (
              <button
                key={mode.key}
                type="button"
                aria-pressed={modes.mode === mode.key}
                onClick={() => modes.setMode(mode.key)}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
        <DataTable<HostInvoice>
          data={HOST_INVOICES}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          paginationMode="infinite"
          maxHeight={INVOICE_BOX_HEIGHT}
          searchable={false}
          defaults={{ limit: INVOICE_COUNT }}
          features={[
            urlState(),
            cards(),
            INVOICE_FILTERS,
            VIRTUALIZE,
            LIST_VIEWS,
            agent,
            link.feature,
          ]}
        />
      </main>
    </div>
  );
}
