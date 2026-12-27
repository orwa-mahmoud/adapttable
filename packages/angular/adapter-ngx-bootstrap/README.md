# @adapttable/ngx-bootstrap

A data table for ngx-bootstrap: Bootstrap form controls with ngx-bootstrap's own
popovers, dropdowns, modals and pagination. Its Bootstrap styles are scoped to the
table, so the rest of the page keeps the look it has.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/ngx-bootstrap/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/ngx-bootstrap tour -->

[![ngx-bootstrap data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/)

<!-- /clips -->

```sh
npm install @adapttable/ngx-bootstrap @adapttable/angular ngx-bootstrap@^22.0.0
```

With pnpm, write `pnpm add` in place of `npm install`.

Load the styles once, in the application's global stylesheet, `src/styles.css`:

```css
@import "@adapttable/ngx-bootstrap/styles.css";
```

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/ngx-bootstrap";
import { standardFeatures } from "@adapttable/ngx-bootstrap/preset";

interface Person {
  id: string;
  name: string;
  team: string;
  budget: number;
}

@Component({
  selector: "people-table",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
      tableLabel="People"
    />
  `,
})
export class PeopleTable {
  readonly people: Person[] = [
    { id: "1", name: "Ada Lovelace", team: "Core", budget: 72600 },
    { id: "2", name: "Grace Hopper", team: "Data", budget: 65300 },
  ];
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", sortable: true },
    { key: "team", filter: { type: "select", options: "auto" } },
    { key: "budget", sortable: true, filter: "numberRange" },
  ];
  readonly rowKey = (person: Person) => person.id;
  readonly features = standardFeatures<Person>({ filters: [] });
}
```

That is search, sorting, filters with removable chips, a column menu, resizing, CSV
export, links that reopen the same view, and cards on a phone. `standardFeatures()` is
that whole set in one import. To ship only what a table uses,
[import its features one by one](https://adapttable.orwamahmoud.com/angular/features/), such as `filters` from
`@adapttable/ngx-bootstrap/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/ngx-bootstrap/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/ngx-bootstrap filtering mobile-cards columns grouping editing pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![ngx-bootstrap data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/filtering/)

**Mobile cards**: rows become cards on a phone

[![ngx-bootstrap data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/mobile-cards/)

**Columns**: hide a column, show it again, drag another one wider

[![ngx-bootstrap data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/columns/)

**Grouping**: fold the groups and change their order

[![ngx-bootstrap data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/grouping/)

**Editing**: double-click a cell, change it, undo it

[![ngx-bootstrap data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![ngx-bootstrap data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/ngx-bootstrap/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ngx-bootstrap/pivot/)

<!-- /clips -->

## Features

Each feature is an import from its own entry and one item in the table's
`features`:

- **Feature composition** through individual kit subpaths and `standardFeatures()`;
  import only the behavior you need
- **Global search, sorting and pagination** for in-memory or host-fetched data,
  with URL-synced state and infinite scrolling on mobile
- **Filtering** with kit-native controls, an AND/OR filter tree,
  header filters, custom filter types, removable chips and saved views
- **Host-drawn controls** with `injectFilter`, `injectSort` and `injectSearch` from `@adapttable/angular/features`; a filter marked `external` leaves the built-in filter UI
- **Custom layouts** with `views()` and template modes: your own list or grid in place of the body, with keyboard navigation, an active row and windowing
- **Column management** with visibility, ordering, pinning, resizing,
  multi-sort, fit-to-content and collapsible column groups
- **Selection and row actions**, including bulk actions, row expansion and
  nested tables using Angular templates or component renderers
- **Inline cell editing**, row and batch editing, validation, save/conflict
  feedback, dirty indicators, undo/redo and keyboard navigation with paste
  and range fill; writes always go through host callbacks
- **Row reordering and row pinning**, pinned summary rows,
  row and column spanning, full-width and separator rows, plus conditional
  row styling and heights
- **Grouping, aggregation and pivot** controls, tree data with hierarchical
  rows, and row/column virtualization for large tables
- **Spreadsheet formula engine and sparkline columns** through the Angular
  binding's formula and sparkline entries
- **CSV and XLSX export**, PDF export and print layout; custom writers and
  host print callbacks remain opt-in
- **Command palette and view controls**: find-in-table, context menus, side
  panel, density, fullscreen and status bar
- **Responsive mobile cards**, shared localized labels and RTL support;
  custom card renderers retain the selection, editing and action shell
- **Angular SSR and hydration** with deterministic initial data, subject to the
  [pagination replay limitation](#known-hydration-replay-limitation)
- **Optional assistant and approval controls** on `/assistant`, backed by the
  separately imported AI bindings

For example:

```ts
import { editing, dirtyIndicators } from "@adapttable/ngx-bootstrap/editing";
import { filters } from "@adapttable/ngx-bootstrap/filters";
import { rowActions } from "@adapttable/ngx-bootstrap/row-actions";

const features = [
  filters(),
  editing(saveCell, { onDirtyChange: showUnsavedCount }),
  dirtyIndicators(),
  rowActions(actions, { layout: "menu" }),
];
```

Individual kit subpaths export each feature factory. `/preset` exports
`standardFeatures()`: search, saved links, phone cards, the columns menu, resizing, fitting, density, CSV export, keyboard Find,
fullscreen, multi-sort, header filters and status bar, with grouping, bulk actions, filters and saved views
included when their options are supplied. Import individual entries when
controlling bundle cost. See the
[Angular feature guide](https://adapttable.orwamahmoud.com/angular/features/)
for the complete entrypoint list and composition rules.

## Compatibility and setup

- Angular 22 (`@angular/common`, `core`, and `forms`)
- ngx-bootstrap `^22.0.0` and RxJS 7.4 or newer within v7
- Zoneless Angular only: ngx-bootstrap 22 does not support zone.js
- Bootstrap CSS 5.3.8 is compiled into the kit's scoped stylesheet

This matches [ngx-bootstrap's official compatibility table](https://github.com/valor-software/ngx-bootstrap#compatibility).
Do not import `bootstrap/dist/css/bootstrap.css`, its RTL variant, or Bootstrap's
JavaScript bundle for this adapter. ngx-bootstrap owns widget behavior.

The kit also uses Angular Forms and RxJS, which `ng new`
installs.

The CSS is scoped even when loaded globally. It is not sufficient to import Bootstrap's
upstream CSS instead: that would style the whole application. To customize tokens,
set Bootstrap custom properties on `.adapttable-ngx-bootstrap`. Pass `theme="dark"`
or `theme="light"` to the table. Standalone exported controls should be placed inside
`<div class="adapttable-ngx-bootstrap" data-bs-theme="dark">` (or `light`). Keep their
overlays inside that boundary; no kit overlay is portaled to `document.body`.

## Custom cells

An `ng-template` draws a column's cells. Add `AdaptCellTemplate` from
`@adapttable/angular` to the component's `imports`:

```html
<adapt-data-table
  [data]="people"
  [columns]="columns"
  [rowKey]="rowKey"
  [features]="features"
>
  <ng-template adaptCellTemplate="name" let-value="value">
    <strong>{{ value }}</strong>
  </ng-template>
</adapt-data-table>
```

## Mobile cards and custom renderers

With `cards()` from `/cards`, or with the preset, the table switches to cards on
narrow screens; `forceMobile` selects that layout explicitly. Cards retain selection, editable fields, row
editing/actions, tree/detail expansion, reorder controls, row pins and
virtualization. Summary rows stay read-only. Labels come from `TableLabels`,
and `dir="rtl"` sets the reading direction.

`renderCard` replaces a data card's field body without replacing its
interactive shell. Pass an Angular `TemplateRef` or standalone component,
using `MobileCardRenderer`, `MobileCardContext` and `MobileCardField` from
`@adapttable/angular`. The context contains `$implicit` / `row`, `index`,
`selected`, `expanded` and `fields`; a component receives the fields it
declares as inputs.

Each field's `value` is a real Angular template, and `context` is the context
to stamp it with. Rendering that pair preserves the column's cell renderer
and any composed editor. Import `NgTemplateOutlet` into the host component:

```html
<ng-template #cardBody let-fields="fields">
  @for (field of fields; track field.column.key) {
  <div>
    @if (field.label) {
    <span>{{ field.label }}</span>
    }
    <ng-container
      [ngTemplateOutlet]="field.value"
      [ngTemplateOutletContext]="field.context"
    />
  </div>
  }
</ng-template>
<adapt-data-table
  [data]="people"
  [columns]="columns"
  [rowKey]="rowKey"
  [features]="features"
  [renderCard]="cardBody"
/>
```

`renderRowActions` works on desktop rows and cards. Its
`RowActionsRenderer` receives `RowActionsContext`: `$implicit` / `row`,
`actions`, `confirm` and live `labels`. Custom controls must preserve the
supplied actions' disabled/visibility rules and confirmation behavior.

`onRowClick` activates rows and cards by a body click or Enter/Space when the
row itself is focused. Interactive children keep their own behavior;
ArrowUp/ArrowDown move between sibling rows with a roving Tab stop. Summary
rows and cards do not activate.

## Styling and change feedback

The root's `DataTableClassNames` type describes `classNames`:

- Cards: `cards`, `card`, `cardRow`, `cardLabel`, `cardValue`, `cardActions`,
  `cardDetail`, `summaryCard`
- Controls: `checkbox`, `treeToggle`, `treeSpacer`, `rowReorderButtons`,
  `rowReorderUp`, `rowReorderDown`
- Actions on desktop and cards: `actionButton`, `rowActionsMenu`,
  `rowActionsTrigger`
- Structural rows: `separatorRow`, `separatorCell`, `fullWidthRow`,
  `fullWidthCell`, `virtualSpacer`

The hooks supplement the shared part and state attributes. `rowAppearance`
adds per-row/card classes, styles and heights.

Pass `isCellFlashing` a live `(rowId, columnKey) => boolean` reader, such as
`injectChangedCellFlash(...).isFlashing`, to mark desktop cells and the
built-in mobile value wrappers with `data-flash`. Custom card bodies own
their wrappers and can apply that reader themselves.

`editing(saveCell, { onDirtyChange })` tracks unsaved edits and reports a
`DirtyEdits` value on mount and when the set changes: `count`, `confirm`,
`confirmRow` and `confirmAll`. Tracking does not require visible indicators.
Add `dirtyIndicators()` to draw the cell and row/card marks; the host's save
or confirmation clears them, never a timer.

## Kit boundary

The binding owns structural Chrome, localized labels, state and interaction models.
The kit supplies Bootstrap form controls (`form-control`, `form-select`,
`form-check-input`), buttons and tables. ngx-bootstrap does not provide separate
button, text-input, checkbox or table components; semantic HTML with Bootstrap's
classes is the upstream-native presentation for those controls.

Overlays use `PopoverDirective`, the `BsDropdown` directives and `ModalDirective`;
pagination uses `PaginationComponent`, and advanced-filter disclosure uses
`CollapseDirective`. The popover has no backdrop. Drawers are native modal
directives styled as edge sheets, with a kit-scoped backdrop and Tab containment.
The modal directive handles Escape and the adapter restores trigger focus. The shared part names stay on their meaningful
control/surface elements. All feature entry points follow the Angular unstyled
feature inventory, including mobile cards, RTL, filtering, editing, grouping,
pivot, tree, row and column operations, saved views, export and optional AI slots.

## Known hydration replay limitation

With ngx-bootstrap **22.0.0** and Angular **22** (verified on 22.2.0), a click on a
native pagination anchor before hydration finishes is lost when Angular replays it. The native
pager calls `preventDefault()` during replay, which Angular rejects and reports
as an error. This affects queued previous/next, numbered and ellipsis anchor
clicks; it is an upstream pagination compatibility limitation.

Server rendering and ordinary hydration work, including preserving server rows
and paging after hydration. A fresh click on the same native control in the same
hydrated app works without reloading; the adapter does not automatically retry
the lost early click.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
