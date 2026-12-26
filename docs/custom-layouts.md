# React table custom layouts — your own list, grid or cards in place of the body

`views()` gives a table view modes. Every `views` table has two built-in
modes, `table` and `cards`, and you add your own: a list, a grid of tiles,
a timeline — any layout you draw. A custom mode replaces only the table's
body. The toolbar, search, filters, chips, the pager and selection keep
working, and the rows your layout receives are already searched, filtered,
sorted and paged.

`views` comes from `@adapttable/react/features`. A table that does not
compose it never loads it.

## Example

```tsx
import { DataTable } from "@adapttable/mantine"; // or mui, chakra, antd, radix, base-ui, shadcn, unstyled
import {
  type CustomLayoutView,
  useTableLink,
  useViews,
  views,
} from "@adapttable/react/features";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  status: string;
  amount: number;
}

const invoices: Invoice[] = [
  {
    id: "1",
    number: "INV-0001",
    customer: "Acme",
    status: "unpaid",
    amount: 1200,
  },
  {
    id: "2",
    number: "INV-0002",
    customer: "Globex",
    status: "paid",
    amount: 480,
  },
  {
    id: "3",
    number: "INV-0003",
    customer: "Initech",
    status: "overdue",
    amount: 3100,
  },
];

function InvoiceTiles({ view }: { view: CustomLayoutView<Invoice> }) {
  if (view.loading) return <p>Loading invoices…</p>;
  if (view.noResults)
    return (
      <p>
        {view.labels.noResults}{" "}
        <button type="button" onClick={view.clearSearchAndFilters}>
          {view.labels.clearAll}
        </button>
      </p>
    );
  if (view.empty) return <p>{view.labels.noData}</p>;
  return (
    <div {...view.containerProps} className="tiles">
      {view.rows.map((row, index) => (
        <article key={view.rowId(row)} {...view.itemProps(row, index)}>
          <h3>{row.number}</h3>
          <p>{row.customer}</p>
          {/* The amount exactly as the table's amount column renders it. */}
          <p>{view.cell(row, "amount")}</p>
        </article>
      ))}
    </div>
  );
}

const invoiceViews = views<Invoice>({
  modes: [
    {
      key: "tiles",
      label: "Tiles",
      itemsPerLine: 3,
      render: (view) => <InvoiceTiles view={view} />,
    },
  ],
});

export function Invoices() {
  const link = useTableLink<Invoice>();
  const modes = useViews(link);
  return (
    <>
      <div role="group" aria-label="View">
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
      <DataTable
        data={invoices}
        rowKey={(row) => row.id}
        columns={[
          { key: "number", header: "Invoice" },
          { key: "customer" },
          { key: "status" },
          {
            key: "amount",
            accessor: (row) =>
              row.amount.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
              }),
          },
        ]}
        features={[invoiceViews, link.feature]}
      />
    </>
  );
}
```

```css
.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}
```

The table does not draw a mode switcher: draw it from `useViews(link)` where
your page wants it — a segmented control in the header, a menu, tabs. See
[host-drawn controls](./host-controls.md) for the link.

## Modes

`views<TRow>({ modes, defaultMode })`:

| Option        | Type                  | Default   | Description                                                      |
| ------------- | --------------------- | --------- | ---------------------------------------------------------------- |
| `modes`       | `ViewModeDef<TRow>[]` | `[]`      | Your modes, offered after `table` and `cards` in declared order. |
| `defaultMode` | `string`              | `"table"` | The mode shown when the URL names none.                          |

Each mode in `modes`:

| Field              | Type                                          | Default  | Description                                                                                |
| ------------------ | --------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| `key`              | `string`                                      | —        | Written to the URL. `table` and `cards` are taken.                                         |
| `label`            | `string`                                      | —        | The mode's name in your switcher.                                                          |
| `render`           | `(view: CustomLayoutView<TRow>) => ReactNode` | —        | Draws the layout in place of the body.                                                     |
| `itemsPerLine`     | `number`                                      | measured | Items on one line of a grid. Omit it and the table measures the first line of your layout. |
| `estimateLineSize` | `number`                                      | `120`    | A line's height in px before it is measured, for the window.                               |

A mode key that is built in or declared twice, or a `defaultMode` that names
no mode, throws when the table mounts.

- **`table`** draws the table as it always does: rows on desktop, the kit's
  mobile cards on a phone.
- **`cards`** draws the kit's own card layout at every width — the same
  cards [mobile](./mobile.md) shows on a phone.
- **Your modes** draw `render` in place of the body. On a phone your layout
  still draws: it receives `view.phone` to adapt.

The names of the built-in modes come from the table's labels
(`viewModeTable`, `viewModeCards`), localized in every locale.

## `useViews(link)`

| Field              | Type                                        | Meaning                                                     |
| ------------------ | ------------------------------------------- | ----------------------------------------------------------- |
| `ready`            | `boolean`                                   | The linked table has mounted and composes `views()`.        |
| `modes`            | `readonly { key: string; label: string }[]` | Every mode, built-in first.                                 |
| `mode`             | `string`                                    | The mode shown.                                             |
| `setMode(key)`     | `(key: string) => void`                     | Shows another mode. An undeclared key warns in development. |
| `activeRowId`      | `string \| undefined`                       | The active row (see below).                                 |
| `setActiveRow(id)` | `(id: string \| undefined) => void`         | Sets or clears the active row.                              |

## What your layout receives

`render` is called with a `CustomLayoutView<TRow>`:

| Field                     | Type                                                  | Meaning                                                                                                                           |
| ------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `rows`                    | `readonly TRow[]`                                     | The rows to draw: after search, filters, sort and paging.                                                                         |
| `rowId(row)`              | `(row: TRow) => string`                               | The row's id, from the table's `rowKey`. Use it as the React `key`.                                                               |
| `containerProps`          | `CustomLayoutContainerProps`                          | Spread on the element that holds the items: `role="list"`, the table's accessible name, and the measuring ref.                    |
| `itemProps(row, index)`   | `(row: TRow, index: number) => CustomLayoutItemProps` | Spread on each item: `role="listitem"`, roving `tabIndex`, `aria-current`, `data-selected` and the key, click and focus handlers. |
| `selection`               | `{ isSelected(row), toggle(row) } \| undefined`       | Present when the table composes selection.                                                                                        |
| `activeRowId`             | `string \| undefined`                                 | The active row.                                                                                                                   |
| `setActiveRow(id)`        | `(id: string \| undefined) => void`                   | Sets or clears it.                                                                                                                |
| `loading`                 | `boolean`                                             | The first page is still loading.                                                                                                  |
| `empty`                   | `boolean`                                             | Nothing is loading and there are no rows.                                                                                         |
| `noResults`               | `boolean`                                             | `empty` is true and search or filters hid the rows.                                                                               |
| `clearSearchAndFilters()` | `() => void`                                          | Clears both, as the table's own empty state does.                                                                                 |
| `labels`                  | `Required<TableLabels>`                               | The table's strings in its locale: `noData`, `noResults`, `clearAll`, …                                                           |
| `phone`                   | `boolean`                                             | The viewport is a phone's.                                                                                                        |
| `cell(row, key)`          | `(row: TRow, key: string) => ReactNode`               | The column's cell for `row`, exactly as the table renders it: `Cell`, `accessor` and formatting included.                         |
| `virtual`                 | `CustomLayoutVirtual<TRow> \| undefined`              | The window, when the table composes `virtualize()` (see below).                                                                   |

Spread `containerProps` and `itemProps`: they carry the roles screen readers
announce, the keyboard handling and the measuring ref. Your own `className`
and `style` go next to them.

`cell(row, key)` warns in development when `key` names no column.

## Keyboard

Items use a roving tab stop: **Tab** enters the layout on one item and
leaves it on the next.

| Key                         | Action                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------- |
| **→** / **←**               | Next / previous item in reading order; the last item of a line moves to the next line. |
| **↓** / **↑**               | Same position on the next / previous line.                                             |
| **Home** / **End**          | First / last item — the last row of the data, scrolled into view when windowed.        |
| **Page Down** / **Page Up** | One screen of items forward / back.                                                    |
| **Enter**                   | Makes the item's row the active row.                                                   |
| **Space**                   | Toggles the row's selection, when the table composes selection.                        |

In a right-to-left table **←** and **→** swap. A click on an item makes its
row active, unless it lands on a button, link or input inside the item; keys
typed into a control inside an item stay with that control.

## Windowing a large layout

Compose `virtualize()` from your kit and the layout draws only the lines in
view. `view.virtual` is then defined: draw its `lines`, each with
`lineProps(line)`, between two spacers of `before` and `after` pixels.

```tsx
import { DataTable } from "@adapttable/mantine";
import { virtualize } from "@adapttable/mantine/virtualize";
import { type CustomLayoutView, views } from "@adapttable/react/features";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
}

function Tile({
  view,
  row,
  index,
}: {
  view: CustomLayoutView<Invoice>;
  row: Invoice;
  index: number;
}) {
  return (
    <article {...view.itemProps(row, index)}>
      <h3>{row.number}</h3>
      <p>{view.cell(row, "amount")}</p>
    </article>
  );
}

function InvoiceGrid({ view }: { view: CustomLayoutView<Invoice> }) {
  const virtual = view.virtual;
  // A paged table has no window: draw the page it holds.
  if (!virtual)
    return (
      <div {...view.containerProps} className="tiles">
        {view.rows.map((row, index) => (
          <Tile key={view.rowId(row)} view={view} row={row} index={index} />
        ))}
      </div>
    );
  return (
    <div {...view.containerProps}>
      <div style={{ height: virtual.before }} />
      {virtual.lines.map((line) => (
        <div key={line.key} {...virtual.lineProps(line)} className="tiles">
          {line.items.map(({ row, index }) => (
            <Tile key={view.rowId(row)} view={view} row={row} index={index} />
          ))}
        </div>
      ))}
      <div style={{ height: virtual.after }} />
    </div>
  );
}

const gridFeatures = [
  virtualize(),
  views<Invoice>({
    defaultMode: "grid",
    modes: [
      {
        key: "grid",
        label: "Grid",
        itemsPerLine: 3,
        render: (view) => <InvoiceGrid view={view} />,
      },
    ],
  }),
];

export function InvoiceArchive({ rows }: { rows: readonly Invoice[] }) {
  return (
    <DataTable
      data={rows}
      rowKey={(row) => row.id}
      columns={[{ key: "number" }, { key: "customer" }, { key: "amount" }]}
      paginationMode="infinite"
      maxHeight={560}
      features={gridFeatures}
    />
  );
}
```

- **A list** is the same with one item per line: `itemsPerLine: 1`, and a
  line element that holds one item.
- **`line.items`** carries each row with its absolute index; pass that index
  to `itemProps`, so the keyboard moves through the whole data, not just the
  window. The last line may be short.
- **`lineProps(line)`** measures each line, so lines of any height work;
  `estimateLineSize` is only the first guess.
- **Scrolling.** With `maxHeight` the layout scrolls inside its own box;
  without it the page scrolls.
- **Loading more.** With `paginationMode="infinite"`, reaching the last line
  loads the next page.
- **`virtual.scrollToIndex(index)`** brings an item into the window. **End**
  and **Page Down** use it and focus the item once it is drawn.
- A paged table draws one page of items with no window: `view.virtual` stays
  `undefined` and `view.rows` holds the page.

## The active row

The active row is the one the user opened: **Enter** or a click on its item
sets it, `aria-current="true"` marks its item, and the id is written to the
URL as `active=<id>`. It survives mode switches and reloads. Read it with
`view.activeRowId` inside the layout, or with `useViews(link).activeRowId`
anywhere on the page.

## Recipe: master-detail

A list mode on the left, the open invoice on the right. The details panel is
the page's own component; it reads the active row through the link.

```tsx
import { DataTable } from "@adapttable/mantine";
import {
  type CustomLayoutView,
  useTableLink,
  useViews,
  views,
} from "@adapttable/react/features";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "1", number: "INV-1001", customer: "Acme", amount: 1200 },
  { id: "2", number: "INV-1002", customer: "Globex", amount: 860 },
];

function InvoiceList({ view }: { view: CustomLayoutView<Invoice> }) {
  return (
    <ul {...view.containerProps} className="invoice-list">
      {view.rows.map((row, index) => (
        <li key={view.rowId(row)} {...view.itemProps(row, index)}>
          <strong>{row.number}</strong> {row.customer}
        </li>
      ))}
    </ul>
  );
}

const listViews = views<Invoice>({
  defaultMode: "list",
  modes: [
    {
      key: "list",
      label: "List",
      itemsPerLine: 1,
      render: (view) => <InvoiceList view={view} />,
    },
  ],
});

export function InvoiceInbox() {
  const link = useTableLink<Invoice>();
  const { activeRowId, setActiveRow } = useViews(link);
  const open = invoices.find((invoice) => invoice.id === activeRowId);
  return (
    <div className="inbox">
      <DataTable
        data={invoices}
        rowKey={(row) => row.id}
        columns={[{ key: "number" }, { key: "customer" }, { key: "amount" }]}
        features={[listViews, link.feature]}
      />
      <aside aria-label="Invoice details">
        {open ? (
          <>
            <h2>{open.number}</h2>
            <p>{open.customer}</p>
            <p>{open.amount}</p>
            <button type="button" onClick={() => setActiveRow(undefined)}>
              Close
            </button>
          </>
        ) : (
          <p>Select an invoice.</p>
        )}
      </aside>
    </div>
  );
}
```

```css
.inbox {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 1rem;
}
.invoice-list [aria-current="true"] {
  background: var(--highlight);
}
```

Because the active row lives in the URL, a shared link opens the same
invoice.

## Related

- [Host-drawn controls](./host-controls.md) — the link, and your own filter,
  sort and search controls.
- [Mobile cards](./mobile.md) — the card layout `cards` shows at every width.
- [Virtualization](./virtualization.md) — `virtualize()` for the table body.
- [Toolbar & view controls](./toolbar-and-view-controls.md) — what the
  built-in toolbar draws.
