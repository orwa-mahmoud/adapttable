# React table host-drawn controls — your own filter, sort and search

A page often has its own controls above a table: a status select in the
page header, a sort menu in a toolbar the app already draws, a search box in
the navigation bar. Host-drawn controls bind those controls to the table.
The table keeps owning the state, so the URL, the chips, saved views and
the assistant see the same values whichever control set them.

Three pieces make it work:

- **`external: true`** on a filter definition takes that filter out of the
  table's own filter UI, so it is drawn only once — by you.
- **`useTableLink()`** creates a link to one table. Compose `link.feature`
  into that table's `features`.
- **`useFilter`, `useSort` and `useSearch`** read the linked table and hand
  back a control: the current value, what to offer, and setters.

All three hooks and `useTableLink` come from `@adapttable/react/features`.

## Example

```tsx
import { DataTable } from "@adapttable/mantine"; // or mui, chakra, antd, radix, base-ui, shadcn, unstyled
import { filters } from "@adapttable/mantine/filters";
import {
  useFilter,
  useSearch,
  useSort,
  useTableLink,
} from "@adapttable/react/features";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  status: "paid" | "unpaid" | "overdue";
  team: string;
  date: string; // ISO date
  amount: number;
}

const invoices: Invoice[] = [
  {
    id: "1",
    number: "INV-0001",
    customer: "Acme",
    status: "unpaid",
    team: "north",
    date: "2026-03-02",
    amount: 1200,
  },
  {
    id: "2",
    number: "INV-0002",
    customer: "Globex",
    status: "paid",
    team: "south",
    date: "2026-02-14",
    amount: 480,
  },
  {
    id: "3",
    number: "INV-0003",
    customer: "Initech",
    status: "overdue",
    team: "north",
    date: "2026-01-20",
    amount: 3100,
  },
];

const invoiceFilters = filters<Invoice>([
  {
    key: "status",
    type: "select",
    label: "Status",
    // Drawn by the page below, not by the Filters popover.
    external: true,
    options: [
      { value: "paid", label: "Paid" },
      { value: "unpaid", label: "Unpaid" },
      { value: "overdue", label: "Overdue" },
    ],
  },
  // Stays in the Filters popover.
  { key: "team", type: "select", label: "Team", options: "auto" },
]);

export function Invoices() {
  const link = useTableLink<Invoice>();
  const status = useFilter(link, "status");
  const sort = useSort(link);
  const search = useSearch(link);

  return (
    <>
      <header className="invoice-bar">
        <select
          aria-label="Status"
          value={typeof status.value === "string" ? status.value : ""}
          onChange={(event) =>
            event.target.value === ""
              ? status.clear()
              : status.set(event.target.value)
          }
        >
          <option value="">Any status</option>
          {status.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort by"
          value={sort.value ?? ""}
          onChange={(event) =>
            event.target.value === ""
              ? sort.clear()
              : sort.set(event.target.value, sort.direction)
          }
        >
          <option value="">Unsorted</option>
          {sort.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={sort.value === undefined}
          onClick={sort.toggleDirection}
        >
          {sort.direction === "desc" ? "Newest first" : "Oldest first"}
        </button>

        <input
          type="search"
          aria-label="Search invoices"
          value={search.value}
          onChange={(event) => search.set(event.target.value)}
        />
      </header>

      <DataTable
        data={invoices}
        rowKey={(row) => row.id}
        searchable={false}
        columns={[
          { key: "number", header: "Invoice" },
          { key: "customer" },
          { key: "status" },
          { key: "team" },
          { key: "date", sortable: true },
          { key: "amount", sortable: true },
        ]}
        features={[invoiceFilters, link.feature]}
      />
    </>
  );
}
```

`searchable={false}` hides the table's own search box, so the page's box is
the only one. Leave it on to have both: they show the same term.

## The link

`useTableLink<TRow>()` returns one link for one table. Compose
`link.feature` into that table's `features`; the hooks read the table through
it.

- **Before the table mounts** every control reports `ready: false`, shows
  empty values, and its setters warn in development instead of writing.
  Render the controls anyway: they fill in on the table's first render.
- **After every table render** the link republishes the table, so a value
  set anywhere — a chip's remove button, a header click, the URL, the
  assistant, a saved view — reaches your controls. A hook redraws your
  component only when what its control shows changed.
- **One table per link.** Composing the same `link.feature` into a second
  mounted table throws. Create one link per table.
- **The table can live anywhere below the hook.** Pass `link` down as a prop
  or through your own context; the hooks only need the link object.

## `useFilter(link, key)`

Binds the filter declared under `key` (in `filters([...])` or a column's
`filter`). Usually that filter is `external`, but any declared filter works:
a control bound to a filter that also shows in the popover stays in sync
with it.

| Field            | Type                              | Meaning                                                                             |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| `ready`          | `boolean`                         | The linked table has mounted and declares `key`.                                    |
| `key`            | `string`                          | The filter's state key.                                                             |
| `label`          | `string`                          | The definition's `label`, or the humanized key.                                     |
| `type`           | `string`                          | The filter type: `select`, `text`, `dateRange`, a custom type…                      |
| `placeholder`    | `string \| undefined`             | The definition's placeholder.                                                       |
| `options`        | `readonly FilterOption[]`         | The choices to offer (see below).                                                   |
| `loadingOptions` | `boolean`                         | An async option list is still loading.                                              |
| `value`          | `FilterValue`                     | The current value: a string, a list for multi-select, `undefined` when unset.       |
| `active`         | `boolean`                         | The filter narrows the rows now.                                                    |
| `set(value)`     | `(value: FilterValue) => void`    | Writes the value. The page resets to 1, the URL and the chip follow.                |
| `clear()`        | `() => void`                      | Clears every state key of the filter, operator and range bounds included.           |
| `range`          | `FilterRangeControl \| undefined` | The two ends of a `dateRange` or `numberRange` filter; `undefined` for other types. |

**Options** come from the definition, in each of its forms:

- a static list — handed back as written;
- `"auto"` — the distinct values the frontend data holds, as the Filters
  popover offers them;
- an async loader `() => Promise<FilterOption[]>` — `loadingOptions` is
  `true` until it resolves, then `options` holds the list. The loader runs
  once per table, shared with the Filters popover; the control never starts
  a second request.

**Range filters.** For `dateRange` and `numberRange`, `range.start` and
`range.end` read the two bounds and `range.setStart(value)` /
`range.setEnd(value)` write one end without touching the other. Pass
`undefined` to clear one end.

```tsx
const due = useFilter(link, "dueAt"); // { key: "dueAt", type: "dateRange" }

<input
  type="date"
  aria-label="Due from"
  value={typeof due.range?.start === "string" ? due.range.start : ""}
  onChange={(event) => due.range?.setStart(event.target.value || undefined)}
/>
<input
  type="date"
  aria-label="Due until"
  value={typeof due.range?.end === "string" ? due.range.end : ""}
  onChange={(event) => due.range?.setEnd(event.target.value || undefined)}
/>
```

## `useSort(link)`

The table's single-column sort, as the toolbar's "Sort by" select reads it.

| Field                  | Type                                                            | Meaning                                                                           |
| ---------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `ready`                | `boolean`                                                       | The linked table has mounted.                                                     |
| `options`              | `readonly SortByOption[]`                                       | Every sortable column, as `{ value, label }`.                                     |
| `value`                | `string \| undefined`                                           | The sorted column's key.                                                          |
| `direction`            | `"asc" \| "desc" \| undefined`                                  | The direction; `undefined` while nothing is sorted.                               |
| `set(key, direction?)` | `(key: string \| undefined, direction?: SortDirection) => void` | Sorts by `key` (`"asc"` when no direction is given); `undefined` clears the sort. |
| `toggleDirection()`    | `() => void`                                                    | Flips the active sort. Warns in development when nothing is sorted.               |
| `clear()`              | `() => void`                                                    | Clears the sort.                                                                  |

A header click, the column menu and the assistant all write the same sort,
so the control follows them.

## `useSearch(link, options?)`

The table's search, typed like the toolbar's search box.

| Field       | Type                     | Meaning                                                                                |
| ----------- | ------------------------ | -------------------------------------------------------------------------------------- |
| `ready`     | `boolean`                | The linked table has mounted.                                                          |
| `value`     | `string`                 | The text in the box: what was typed, or the committed term after the table changes it. |
| `set(text)` | `(text: string) => void` | Updates the text and commits it, trimmed, after `debounceMs` (300 ms by default).      |
| `clear()`   | `() => void`             | Empties the box and commits an empty search at once.                                   |

`useSearch(link, { debounceMs: 0 })` commits on every keystroke — useful
when the table's data is local and small.

## `usePagination(link)`

The table's paging, for a pager the page draws. Its fields are the props of
each kit's `PaginationFooter`, so `<PaginationFooter {...pagination} />` draws
the kit's own pager; pass `pager={false}` to the table to leave its pager out.
See [pagination](./pagination.md#draw-your-own-pager).

| Field                   | Type                      | Meaning                                                                 |
| ----------------------- | ------------------------- | ----------------------------------------------------------------------- |
| `ready`                 | `boolean`                 | The linked table has mounted.                                           |
| `page` / `totalPages`   | `number`                  | The 1-based page and the page count, at least 1.                        |
| `limit`                 | `number`                  | Rows per page.                                                          |
| `defaultLimit`          | `number \| undefined`     | The table's own page size, kept in the size list.                       |
| `pageSizeOptions`       | `readonly number[]`       | The sizes to offer.                                                     |
| `total`                 | `number \| undefined`     | Rows matching the query; `undefined` when the source cannot count them. |
| `fromIndex` / `toIndex` | `number`                  | The 1-based range of the rows on this page.                             |
| `onPageChange(page)`    | `(page: number) => void`  | Moves to a page, clamped to the known pages.                            |
| `onLimitChange(limit)`  | `(limit: number) => void` | Changes the page size.                                                  |

## What stays the same

Host-drawn controls change where a control is drawn, never what the table
does with the value:

- **URL state.** The values write the same parameters as the built-in
  controls: `f_status` for a filter, `f_<key>From` / `f_<key>To` and
  `f_<key>Min` / `f_<key>Max` for ranges, `sortBy` and `sortDir`, and `q`.
  A shared link reopens with your controls showing the same values. See
  [URL state](./url-state.md).
- **Chips.** An active external filter still shows its chip, and the chip's
  remove button clears your control.
- **Saved views** capture and restore external filters, the sort and the
  search with everything else ([saved views](./saved-views.md)).
- **The assistant.** An external filter keeps its entry in the agent's
  catalog. When the agent calls `view.setFilters`, `view.setSort` or
  `view.setSearch`, your controls show the new values
  ([agent capabilities](./agent-capabilities.md)).
- **Server data.** On a server or query source the values reach your
  backend in the same query as before ([server queries](./server-queries.md)).

## What `external` removes

An `external` filter leaves every built-in filter surface: the Filters
popover and drawer, the AND/OR builder, the header filter row and the header
funnel. When every declared filter is external, the toolbar's Filters button
is hidden too. The filter's state key, URL parameter, chip and assistant
entry stay.

## Related

- [Filtering](./filtering.md) — filter definitions, types and options.
- [Sorting](./sorting.md) and [Search](./search.md) — the built-in controls.
- [Toolbar & view controls](./toolbar-and-view-controls.md) — what the
  built-in toolbar draws.
- [Custom layouts](./custom-layouts.md) — your own layout in place of the
  table body, with `useViews` for the mode switcher.
