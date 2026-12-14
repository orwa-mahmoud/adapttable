# Angular host-drawn controls

Bind your page's own filter, sort and search controls to an Angular table
with signals. The table keeps owning the state, so the URL, the chips, saved
views and the assistant see the same values whichever control set them.

Mark the filter `external: true` so the table's own filter UI leaves it out,
create a link with `injectTableLink()`, compose `link.feature` into the
table's `features`, and read the controls with `injectFilter`, `injectSort`
and `injectSearch`. All four come from `@adapttable/angular/features` and run
in an injection context, such as a field initializer.

```ts
import type { ColumnDef } from "@adapttable/angular";
import {
  injectFilter,
  injectSearch,
  injectSort,
  injectTableLink,
} from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { filters } from "@adapttable/angular-unstyled/filters";
import { ChangeDetectionStrategy, Component } from "@angular/core";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  status: string;
  team: string;
  date: string;
  amount: number;
}

@Component({
  selector: "app-invoices",
  imports: [AdaptDataTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <select
        aria-label="Status"
        [value]="statusValue()"
        (change)="setStatus($event)"
      >
        <option value="">Any status</option>
        @for (option of status.options(); track option.value) {
          <option [value]="option.value">{{ option.label }}</option>
        }
      </select>
      <select
        aria-label="Sort by"
        [value]="sort.value() ?? ''"
        (change)="setSort($event)"
      >
        <option value="">Unsorted</option>
        @for (option of sort.options(); track option.value) {
          <option [value]="option.value">{{ option.label }}</option>
        }
      </select>
      <button
        type="button"
        [disabled]="sort.value() === undefined"
        (click)="sort.toggleDirection()"
      >
        {{ sort.direction() === "desc" ? "Newest first" : "Oldest first" }}
      </button>
      <input
        type="search"
        aria-label="Search invoices"
        [value]="search.value()"
        (input)="setSearch($event)"
      />
    </header>
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [searchable]="false"
      [features]="features"
    />
  `,
})
export class Invoices {
  readonly link = injectTableLink<Invoice>();
  readonly status = injectFilter(this.link, "status");
  readonly sort = injectSort(this.link);
  readonly search = injectSearch(this.link);

  readonly rows: Invoice[] = [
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
  ];
  readonly columns: ColumnDef<Invoice>[] = [
    { key: "number", header: "Invoice" },
    { key: "customer" },
    { key: "status" },
    { key: "team" },
    { key: "date", sortable: true },
    { key: "amount", sortable: true },
  ];
  readonly features = [
    filters<Invoice>([
      {
        key: "status",
        type: "select",
        label: "Status",
        // Drawn by this component, not by the Filters popover.
        external: true,
        options: [
          { value: "paid", label: "Paid" },
          { value: "unpaid", label: "Unpaid" },
        ],
      },
      // Stays in the Filters popover.
      { key: "team", type: "select", label: "Team", options: "auto" },
    ]),
    this.link.feature,
  ];
  readonly rowKey = (row: Invoice) => row.id;

  statusValue(): string {
    const value = this.status.value();
    return typeof value === "string" ? value : "";
  }

  setStatus(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === "") this.status.clear();
    else this.status.set(value);
  }

  setSort(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === "") this.sort.clear();
    else this.sort.set(value, this.sort.direction());
  }

  setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }
}
```

`[searchable]="false"` hides the table's own search box, so the page's box is
the only one. Leave it on to have both: they show the same term.

## The link

`injectTableLink<TRow>()` returns one link for one table; compose
`link.feature` into that table's `features`. The table can live in another
component: pass `link` as an input or through your own injection token.

Before the table mounts, every control's `ready()` is `false`, its values are
empty, and its setters warn in development instead of writing. After that,
every change reaches the controls, whatever made it: a chip's remove button,
a header click, the URL, the assistant, a saved view. Composing the same
`link.feature` into a second mounted table throws.

## Controls

Each field is a signal; setters are plain functions.

| Function                              | Fields                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `injectFilter(link, key)`             | `ready`, `key`, `label`, `type`, `placeholder`, `options`, `loadingOptions`, `value`, `active`, `range`; `set(value)`, `clear()`. Binds the filter declared under `key`; any declared filter works, an `external` one is drawn only by you.                                                                                 |
| `injectSort(link)`                    | `ready`, `options` (every sortable column as `{ value, label }`), `value` (the sorted key), `direction`; `set(key, direction?)` (`"asc"` when omitted, `undefined` clears), `toggleDirection()`, `clear()`.                                                                                                                 |
| `injectSearch(link, { debounceMs? })` | `ready`, `value` (the typed text); `set(text)` commits it, trimmed, after `debounceMs` (300 ms by default) or when the box loses focus; `clear()` commits an empty search at once.                                                                                                                                          |
| `injectPagination(link)`              | `ready`, `page`, `totalPages`, `limit`, `defaultLimit`, `pageSizeOptions`, `total` (`undefined` when the source cannot count), `fromIndex`, `toIndex`, `control` (the whole paging, for a kit pager's `[pagination]`); `onPageChange(page)`, `onLimitChange(limit)`. See [pagination](./pagination.md#draw-your-own-pager). |
| `injectViews(link)`                   | The view modes and the active row; see [custom layouts](./custom-layouts.md).                                                                                                                                                                                                                                               |

`options()` follows the definition: a static list as written, `"auto"` as
the distinct values the frontend data holds, or an async loader's list once
it resolves — `loadingOptions()` is `true` until then. The loader runs once
per table, shared with the Filters popover.

`clear()` clears every state key of the filter, operator and range bounds
included. For `dateRange` and `numberRange`, `range()` exposes `start`,
`end`, `setStart(value)` and `setEnd(value)`, so each end binds to its own
input:

```ts
import type { ColumnDef } from "@adapttable/angular";
import { injectFilter, injectTableLink } from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { filters } from "@adapttable/angular-unstyled/filters";
import { ChangeDetectionStrategy, Component } from "@angular/core";

interface Task {
  id: string;
  title: string;
  dueAt: string;
}

type Bound = "start" | "end";

@Component({
  selector: "app-due-range",
  imports: [AdaptDataTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      type="date"
      aria-label="Due from"
      [value]="bound('start')"
      (change)="setBound('start', $event)"
    />
    <input
      type="date"
      aria-label="Due until"
      [value]="bound('end')"
      (change)="setBound('end', $event)"
    />
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  `,
})
export class DueRange {
  readonly link = injectTableLink<Task>();
  readonly due = injectFilter(this.link, "dueAt");
  readonly rows: Task[] = [
    { id: "1", title: "Renew contract", dueAt: "2026-04-01" },
    { id: "2", title: "File taxes", dueAt: "2026-05-15" },
  ];
  readonly columns: ColumnDef<Task>[] = [{ key: "title" }, { key: "dueAt" }];
  readonly features = [
    filters<Task>([{ key: "dueAt", type: "dateRange", external: true }]),
    this.link.feature,
  ];
  readonly rowKey = (row: Task) => row.id;

  bound(end: Bound): string {
    const value = this.due.range()?.[end];
    return typeof value === "string" ? value : "";
  }

  setBound(end: Bound, event: Event): void {
    const value = (event.target as HTMLInputElement).value || undefined;
    const range = this.due.range();
    if (end === "start") range?.setStart(value);
    else range?.setEnd(value);
  }
}
```

## What stays the same

- **URL state.** Values write the same parameters as the built-in controls:
  `f_<key>` for a filter (`From`/`To` or `Min`/`Max` suffixes for ranges),
  `sortBy` and `sortDir`, and `q` ([URL state](./url-state.md)).
- **Chips.** An active external filter keeps its chip; removing the chip
  clears your control.
- **Saved views** capture and restore external filters, the sort and the
  search ([saved views](./saved-views.md)).
- **The assistant.** An external filter keeps its catalog entry. When the
  agent calls `view.setFilters`, `view.setSort` or `view.setSearch`, your
  controls show the new values ([agent capabilities](./agent-capabilities.md)).

An `external` filter leaves the Filters popover and drawer, the AND/OR
builder, the header filter row and the header funnel. When every declared
filter is external, the Filters button is hidden.

## Related

- [Filtering](./filtering.md), [Sorting](./sorting.md) and [Search](./search.md)
  — the built-in controls.
- [Toolbar & view controls](./toolbar-and-view-controls.md) — what the
  built-in toolbar draws.
- [Custom layouts](./custom-layouts.md) — your own layout in place of the
  body.
