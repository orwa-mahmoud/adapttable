# @adapttable/ng-bootstrap

A data table for ng-bootstrap: Bootstrap form controls with ng-bootstrap's own
popovers, dropdowns, offcanvas, modals and pagination. Its Bootstrap styles are
scoped to the table, so the rest of the page keeps the look it has.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/ng-bootstrap/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/ng-bootstrap tour -->

[![ng-bootstrap data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/)

<!-- /clips -->

```sh
npx ng add @angular/localize
npm install @adapttable/ng-bootstrap @adapttable/angular @ng-bootstrap/ng-bootstrap@^21.0.0 @popperjs/core@^2.11.8
```

With pnpm, write `pnpm ng add` in place of `npx ng add` and `pnpm add` in place of `npm install`.

Load the styles once, in the application's global stylesheet, `src/styles.css`:

```css
@import "@adapttable/ng-bootstrap/styles.css";
```

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/ng-bootstrap";
import { standardFeatures } from "@adapttable/ng-bootstrap/preset";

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
`@adapttable/ng-bootstrap/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/ng-bootstrap/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/ng-bootstrap columns mobile-cards filtering editing grouping pivot -->

**Columns**: hide a column, show it again, drag another one wider

[![ng-bootstrap data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/columns/)

**Mobile cards**: rows become cards on a phone

[![ng-bootstrap data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/mobile-cards/)

**Filtering**: filter the rows, then remove the filter by its chip

[![ng-bootstrap data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/filtering/)

**Editing**: double-click a cell, change it, undo it

[![ng-bootstrap data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/editing/)

**Grouping**: fold the groups and change their order

[![ng-bootstrap data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/grouping/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![ng-bootstrap data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/ng-bootstrap/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-bootstrap/pivot/)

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
- **Angular SSR and hydration** with deterministic initial data
- **Optional assistant and approval controls** on `/assistant`, backed by the
  separately imported AI bindings

For example:

```ts
import { editing, dirtyIndicators } from "@adapttable/ng-bootstrap/editing";
import { filters } from "@adapttable/ng-bootstrap/filters";
import { rowActions } from "@adapttable/ng-bootstrap/row-actions";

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

- Angular 22 (`@angular/common`, `core`, `forms`, and `localize`)
- ng-bootstrap 21, Popper 2.11.8, and RxJS 7.4 or newer within v7
- Bootstrap CSS 5.3.8 is compiled into the kit's scoped stylesheet

This matches [ng-bootstrap's official compatibility table](https://github.com/ng-bootstrap/ng-bootstrap#dependencies).
Do not import `bootstrap/dist/css/bootstrap.css`, its RTL variant, or Bootstrap's
JavaScript bundle for this adapter. ng-bootstrap owns widget behavior.

The schematic installs the `@angular/localize` release that
matches the application's Angular and adds `@angular/localize/init` to the
build's `polyfills` in `angular.json`. The kit also uses Angular Forms and RxJS,
which `ng new` installs.

The CSS is scoped even when loaded globally. It is not sufficient to import Bootstrap's
upstream CSS instead: that would style the whole application. To customize tokens,
set Bootstrap custom properties on `.adapttable-ng-bootstrap`. Pass `theme="dark"`
or `theme="light"` to the table. Standalone exported controls should be placed inside
`<div class="adapttable-ng-bootstrap" data-bs-theme="dark">` (or `light`). Keep their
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
`form-check-input`), buttons and tables. ng-bootstrap does not provide separate
button, text-input, checkbox or table components; semantic HTML with Bootstrap's
classes is the upstream-native presentation for those controls.

Overlays use `NgbPopover`, `NgbDropdown`, `NgbOffcanvas` and `NgbModal`; pagination
uses `NgbPagination`, and advanced-filter disclosure uses `NgbCollapse`. The
popover has no backdrop. Drawers and modal sheets have real native backdrops,
focus containment and dismissal. The shared part names stay on their meaningful
control/surface elements. All feature entry points follow the Angular unstyled
feature inventory, including mobile cards, RTL, filtering, editing, grouping,
pivot, tree, row and column operations, saved views, export and optional AI slots.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
