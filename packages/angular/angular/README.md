# @adapttable/angular

A data table in your own Angular markup, on signals. `injectDataTable` gives you the rows,
the state and the attributes for each element, and you write the template. Search, sorting,
filters, pages, selection and shareable links are done.

**[Headless guide](https://adapttable.orwamahmoud.com/angular/headless/)** · **[Live demo](https://adapttable.orwamahmoud.com/angular/demo/unstyled/)** · **[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/unstyled grouping -->

**Grouping**: fold the groups and change their order

[![Unstyled data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/unstyled/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/unstyled/grouping/)

<!-- /clips -->

```bash
pnpm add @adapttable/angular @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`.

For a finished table, install the package of your UI kit: [`@adapttable/angular-material`](https://www.npmjs.com/package/@adapttable/angular-material),
[`@adapttable/ng-zorro`](https://www.npmjs.com/package/@adapttable/ng-zorro), [`@adapttable/spartan`](https://www.npmjs.com/package/@adapttable/spartan), [`@adapttable/taiga-ui`](https://www.npmjs.com/package/@adapttable/taiga-ui),
[`@adapttable/ng-bootstrap`](https://www.npmjs.com/package/@adapttable/ng-bootstrap), [`@adapttable/ngx-bootstrap`](https://www.npmjs.com/package/@adapttable/ngx-bootstrap), [`@adapttable/angular-aria`](https://www.npmjs.com/package/@adapttable/angular-aria),
[`@adapttable/angular-cdk`](https://www.npmjs.com/package/@adapttable/angular-cdk), or [`@adapttable/angular-unstyled`](https://www.npmjs.com/package/@adapttable/angular-unstyled) for your own CSS.

## Usage

```ts
import { Component, input } from "@angular/core";
import {
  AdaptAttrs,
  AdaptCell,
  AdaptHeader,
} from "@adapttable/angular/adapter";
import {
  type ColumnDef,
  injectDataTable,
  injectFrontendData,
} from "@adapttable/angular";

interface Person {
  id: string;
  name: string;
  age: number;
}

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "age", sortable: true },
];

@Component({
  selector: "people-table",
  imports: [AdaptAttrs, AdaptCell, AdaptHeader],
  template: `
    <input [adaptAttrs]="table.searchInputAttrs()" />
    <table [adaptAttrs]="table.tableAttrs()">
      <thead>
        <tr [adaptAttrs]="table.headerRowAttrs()">
          @for (column of table.columns(); track column.key) {
            <th [adaptAttrs]="table.headerCellAttrs(column)">
              <button [adaptAttrs]="table.sortButtonAttrs(column)">
                <span [adaptHeader]="column"></span>
              </button>
            </th>
          }
        </tr>
      </thead>
      <tbody>
        @for (row of table.rows(); track table.rowKey(row); let i = $index) {
          <tr [adaptAttrs]="table.rowAttrs(row, i)">
            @for (column of table.columns(); track column.key) {
              <td
                [adaptAttrs]="table.cellAttrs(column)"
                [adaptCell]="column"
                [adaptCellRow]="row"
                [adaptCellIndex]="i"
              ></td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class PeopleTable {
  readonly data = input.required<Person[]>();
  readonly table = injectDataTable({
    source: injectFrontendData({ data: this.data, columns }),
    columns,
    rowKey: (row) => row.id,
  });
}
```

Sort, search and page live in the URL, so a reload or a shared link restores
them. Provide `ADAPTTABLE_URL_ADAPTER` to keep them somewhere else, or pass
`urlSync: false` to keep them in memory.

## See it work

This package draws no controls. The clips show it under the native HTML kit, [`@adapttable/angular-unstyled`](https://www.npmjs.com/package/@adapttable/angular-unstyled).

<!-- clips: angular/unstyled filtering editing pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Unstyled data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/unstyled/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/unstyled/filtering/)

**Editing**: double-click a cell, change it, undo it

[![Unstyled data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/unstyled/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/unstyled/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Unstyled data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/unstyled/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/unstyled/pivot/)

<!-- /clips -->

## API

- `injectDataTable` — headless table state and the attributes each element
  carries, as signals
- `injectFrontendData` — the in-memory data tier
- `injectTableUrlState` — the URL-synced view state
- `ColumnDef` — an Angular column whose `cell`, `headerCell` and `footer` are
  an `ng-template` or a component
- `AdaptCell`, `AdaptHeader`, `AdaptCellTemplate`, `AdaptAttrs` — render a
  column's content and apply attribute records
- `provideAdaptTableFeatures` / `ADAPTTABLE_FEATURES` — compose features
  through dependency injection
- `fromStore` — any `@adapttable/core` store as a read-only signal

## Public entries

Application hooks and composition contracts are at the root.
Use `@adapttable/angular/features` for headless feature factories and
`@adapttable/angular/adapter` for structural Chrome, rendering directives, kit
models and controllers. `AdaptCellTemplate` stays at the root. The specialized
formula, pivot, router, sparkline and stream entries retain their paths.

## Shared adapter models

`AdaptDataTableShell` owns signal inputs and outputs, feature lifecycles,
data and URL composition, editing, filters, focus and body virtualization.
All nine Angular kits inherit it. `TableView`, `BodyRow`, `BodyCellView`,
`BodySlot`, `RowActionsCell` and `DataTableClassNames` are shared contracts;
the existing adapter exports keep resolving to them.

Adapter authors can reuse `AdaptDesktopTableModel`, `AdaptMobileCardsModel`,
the column-menu and group-header model bases, and filter-field model bases.
These directives render no controls. Each adapter keeps its native templates,
controls, renderer slots, styling and overlay integration. Its desktop and
mobile surface references (`#desktopSurface` and `#mobileSurface`) expose
`scrollElement()` to the shared shell for virtualization. Filter overlays and
menus can continue using a kit's own portals, positioning and focus management.

`injectPopoverSpace` measures room below an open overlay's origin and updates
on resize and scrolling. Adapter authors supply the origin, open state and
space reserved for their native surface's padding, arrow and viewport gutter.
The binding renders no controls and does not choose the kit's positioning.

`injectBulkBarRunner` coordinates a kit’s bulk bar from its live props: labels
and confirmation are read when the action runs, and only success clears
selection. The kit continues drawing the bar and its native buttons.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Features](https://adapttable.orwamahmoud.com/angular/features/) · [Client and server data](https://adapttable.orwamahmoud.com/angular/data-tiers/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/) · [API](https://adapttable.orwamahmoud.com/react/api/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.
Angular 20 supports that floor; Angular 22 requires Node 22.22.3+, 24.15.0+, or 26+ instead.
Requires Angular **20, 21 or 22** (`@angular/core` and `@angular/common`).

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
