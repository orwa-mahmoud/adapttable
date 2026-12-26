# Angular table URL state

Compose `urlState()` and an Angular table keeps its page, sort, search and filters
in the address bar. A reload, a shared link and the back button land on the same
rows. A table without the feature keeps its view in memory.

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { urlState } from "@adapttable/angular-unstyled/url-state";

interface Person {
  id: string;
  name: string;
}
interface Order {
  id: string;
  total: number;
}

@Component({
  selector: "people-and-orders",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="peopleColumns"
      [rowKey]="personKey"
      [features]="peopleFeatures"
      tableLabel="People"
    />
    <adapt-data-table
      [data]="orders"
      [columns]="orderColumns"
      [rowKey]="orderKey"
      [features]="orderFeatures"
      tableLabel="Orders"
    />
  `,
})
export class PeopleAndOrders {
  readonly people: Person[] = [{ id: "ada", name: "Ada" }];
  readonly orders: Order[] = [{ id: "o-1", total: 120 }];
  readonly peopleColumns: ColumnDef<Person>[] = [
    { key: "name", sortable: true },
  ];
  readonly orderColumns: ColumnDef<Order>[] = [
    { key: "total", sortable: true },
  ];
  readonly personKey = (person: Person) => person.id;
  readonly orderKey = (order: Order) => order.id;
  readonly peopleFeatures = [urlState({ key: "people" })];
  readonly orderFeatures = [urlState({ key: "orders" })];
}
```

`key` prefixes the table's parameters: the first table writes `people.sort` and
`people.page`, the second `orders.sort` and `orders.page`. Unrelated application
parameters stay intact. Tables without distinct keys overwrite each other's view
and receive a development warning.

`standardFeatures()` includes the feature, with the same options under
`urlState`: `standardFeatures({ urlState: { key: "people" } })`, or
`standardFeatures({ urlState: false })` for a table that stays in memory.

## History API or Angular Router

Without a provider, `urlState()` uses the browser History API. For a Router-based
application, register the actual secondary-entry provider alongside your
existing router providers:

```ts
import { provideAdaptTableRouterUrl } from "@adapttable/angular/router";

const tableUrlProvider = provideAdaptTableRouterUrl();
// Add tableUrlProvider to bootstrapApplication's providers, or route providers.
```

`provideAdaptTableRouterUrl()` provides `ADAPTTABLE_URL_ADAPTER` from the
binding. The adapter writes through `Router.navigateByUrl`, preserving the
path and fragment, replacing the history entry unless a write requests a
push. It reads its own write immediately and observes settled
`NavigationEnd` events for back, forward and link navigation. Its Router
subscription ends with the injection context.

For another router or storage backend, provide a `UrlStateAdapter` through
`ADAPTTABLE_URL_ADAPTER`. `urlState({ adapter })` gives one table its
own, and the binding injectors accept a `urlAdapter`. A table without `urlState()`
uses its private memory store even when a global adapter exists.

## State and defaults

The base store includes page, limit, search (`q`), sorting, grouping and
simple filter keys (`f_*`). The AND/OR tree uses `ft`. Row pins (`rowPin`),
density, find, pivot and formulas join when their feature is composed. Column
visibility, order, widths, pins, names and column-group collapse reach the URL
only when you bind `injectColumnLayoutUrlState` to `[columnLayout]` and
`(columnLayoutChange)`, as [column management](./column-management.md) shows.
Collapsed row groups need `injectGroupCollapseUrlState`.

`[defaults]` supplies values while the URL has no value for that key.
Clearing a defaulted value records an explicit empty parameter so it does
not reappear. In a custom integration, `injectTableUrlState` accepts signal-backed
defaults, `urlSync`, `urlAdapter` and `urlKey`, and exposes a `state()` signal with
setters such as `setSearch`, `setSortLevels`, `setPage`, `setExtra` and `setFilterTree`.
Changing that controller's `urlSync` selects the real URL or its retained
private backend; only the selected backend keeps a subscription and namespace
claim. The table data controller similarly transfers URL ownership when its
active frontend/server tier changes, so an inactive tier cannot rewrite the
reader's query.

A table that never syncs with the URL can leave the URL code out of its
bundle: `injectLocalFrontendData` takes the options of `injectFrontendData`
without `urlAdapter`, `urlSync` and `urlKey` (`LocalFrontendDataOptions`) and
keeps the view state in the table's store. `injectLocalTableViewState`
(`LocalTableViewStateOptions`: `defaults`, `numberExtraKeys`,
`arrayExtraKeys`, `injector`) returns the same `state()` signal and setters as
`injectTableUrlState` from memory alone.

`injectColumnLayoutUrlState` and `injectGroupCollapseUrlState` serve a kit
table and a custom shell alike. `injectDensityUrlState` and
`injectRowPinningUrlState` are for a custom shell or for state your component
holds. Pivot and formula slices come from
`@adapttable/angular/pivot` and `@adapttable/angular/formula`. All slices for
one table must share its adapter and namespace. Debounced slice writes flush
when their injection context is destroyed.

Row data, renderers, selection and row-detail expansion are not URL
snapshots. Tree-node expansion is separate from group collapse and is not
automatically serialized by the tree feature. Use explicit host persistence
where those states matter.

## SSR and saved views

On the server, absent an explicit adapter, the binding reads the request's
query string through `PlatformLocation` into a memory adapter. It does not
access a browser history object. The client must receive the same request
state and data for hydration; see [Angular SSR](./ssr-rsc.md).

[Saved views](./saved-views.md) capture the recognized parameters for one
namespace and apply them without replacing other tables' parameters. The
shared codec validates its schema marker and limits one serialized table
slice to 8,192 characters. Unknown schema versions or oversized state do not
restore an arbitrary view. Share public filter values only; URLs may appear
in browser history, logs and copied links.
