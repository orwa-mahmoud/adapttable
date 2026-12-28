# Angular table pagination: client-side and server-side

Pagination belongs to the source. All supported Angular kits render the same source
state through their own controls. Pages are one-based, and `total` is the
count of every matching row, not just the current page.

## Set the initial page size

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";

interface Person {
  id: string;
  name: string;
}

@Component({
  selector: "paged-people-table",
  standalone: true,
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [defaults]="{ limit: 50 }"
      paginationMode="paged"
      tableLabel="People"
    />
  `,
})
export class PagedPeopleTable {
  readonly people: Person[] = Array.from({ length: 120 }, (_, index) => ({
    id: String(index + 1),
    name: `Person ${index + 1}`,
  }));
  readonly columns: ColumnDef<Person>[] = [{ key: "name", sortable: true }];
  readonly rowKey = (row: Person) => row.id;
}
```

`defaults` apply when the URL has no corresponding value. The shell reads
them at initialization; use the source's `setLimit` and `setPage` methods to
change the live view. The default limit is 25. The page-size chooser retains
your initial limit even after the reader chooses a different size.

## Choose a mode

- `"paged"` renders the numbered pager and rows-per-page controls
- `"infinite"` extends the visible rows using `fetchNextPage`
- `"auto"` is the default: desktop uses pages, mobile uses infinite loading

`forceMobile` selects the card layout and influences automatic mode. A
source from `injectServerData` or `injectQuerySource` pages as the table's
`paginationMode` says, unless it was given a mode of its own; in automatic
mode, give it the same `forceMobile` as the table.

Infinite mode offers a load-more control and observes the load-more area as
it approaches the viewport. The source prevents concurrent append requests
and stops at the end. Compose [virtualization](./virtualization.md) when a
large growing row list should render only its visible window. Infinite
loading by itself is not virtualization.

## Server-side pagination in Angular

Use server-side pagination when an API owns the complete dataset. Build an
`injectServerData` source over its current page (`rows`), the full matching
count (`total`) and a stable loader (`onQueryChange`), and bind it to
`[source]`. Do not slice the returned page again in the host.
The [complete server-side Angular table example](./data-tiers.md#server-pages-with-cancellation-and-errors)
includes a standalone component, a POST request, cancellation, loading and
error signals, and the response key needed to reject stale pages.

For a page-number endpoint, translate the one-based query page into the
backend's offset as `(page - 1) * limit`. Apply search, filters and sorting
before that offset and limit, and compute `total` with the same filters.
Changing from page size 25 to 50 must request a new first page, rather than
reuse rows from the previous page size.

## Cursor pagination and infinite scrolling

On a server source, changing page invokes its `onQueryChange`; the host publishes
that page's rows, total, loading state and response key. Search, filtering,
sorting and page-size changes reset the view to page 1. If a total shrinks
past the current page, built-in sources clamp the requested page into range.

For cursor endpoints, `injectServerData` accepts `nextCursor` and
`supports: { cursor: true }`. `injectQuerySource` takes a `nextCursor(page)`
extractor with the same declared support. Tokens are opaque: preserve the
exact token returned by the server and return `null` when exhausted. The
source maintains the visited cursor trail; do not invent an offset from a
cursor string or promise arbitrary jumps to unfetched pages. With `total: 0`
the pager counts the pages visited plus the next one and shows no row range. With a real
`total` the buttons offer the same pages, and "Page 2 of 28" names them all.

When the next page of an infinite list fails, the loaded rows stay and the
error, or your `#error` template, stands under them with Retry.

For a custom pager, read `table.pagination()` and `table.pagerSlots()` from
`injectDataTable`, then call `table.setPage` and `table.setLimit`. For a
custom infinite surface, preserve the complete `loadMoreAttrs()` and
`loadMoreButtonAttrs()` records with `AdaptAttrs`.

## Draw your own pager

`[pager]="false"` leaves the built-in pager out while the table keeps paging
the same source, URL keys and agent commands included. To place the kit's
pager elsewhere, link the table and feed the kit's `AdaptPaginationFooter`
from `injectPagination`:

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import {
  injectPagination,
  injectTableLink,
} from "@adapttable/angular/features";
import {
  AdaptDataTable,
  AdaptPaginationFooter, // every kit exports its pager
} from "@adapttable/angular-unstyled";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

@Component({
  selector: "app-invoices",
  imports: [AdaptDataTable, AdaptPaginationFooter],
  template: `
    <adapt-data-table
      [data]="invoices"
      [columns]="columns"
      [rowKey]="rowKey"
      [pager]="false"
      [features]="[link.feature]"
    />
    <footer>
      <adapt-pagination-footer [pagination]="pagination.control()" />
    </footer>
  `,
})
export class Invoices {
  readonly invoices: Invoice[] = [
    { id: "INV-1", customer: "Atelier North", amount: 1250 },
    { id: "INV-2", customer: "Common Ground", amount: 810 },
  ];
  readonly columns: ColumnDef<Invoice>[] = [
    { key: "customer" },
    { key: "amount" },
  ];
  readonly rowKey = (row: Invoice) => row.id;
  readonly link = injectTableLink<Invoice>();
  readonly pagination = injectPagination(this.link);
}
```

`AdaptPaginationFooter` also takes `[labels]` and `[dir]`, as the table does.

## State and feedback

[`urlState()`](./url-state.md) stores page and limit in the address. Give each of
several tables on one page its own `key`. Keep the permanent table status
announcer when rendering headlessly, and announce the actual visible range.
Do not remove current rows merely to represent a background refresh. Surface
fetch failures and offer retry only when the source supplies it.

See [Data tiers](./data-tiers.md), [Mobile cards](./mobile.md),
[Headless rendering](./headless.md) and the
[server query contract](../server-queries.md).
