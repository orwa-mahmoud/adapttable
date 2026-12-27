# @adapttable/angular-aria

An accessible data table built on Angular Aria. The pager, the menus, the choices and
the advanced filters use Aria's toolbar, menu, combobox, listbox and accordion
directives, in a neutral look you theme with CSS custom properties.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/aria/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/aria/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/aria tour -->

[![Angular Aria data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/aria/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/)

<!-- /clips -->

```sh
npm install @adapttable/angular-aria @adapttable/angular @angular/aria@^22.2.1 @angular/cdk@^22.2.1
```

With pnpm, write `pnpm add` in place of `npm install`.

Load the styles once, in the application's global stylesheet, `src/styles.css`:

```css
@import "@angular/cdk/overlay-prebuilt.css";
@import "@adapttable/angular-aria/styles.css";
```

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-aria";
import { standardFeatures } from "@adapttable/angular-aria/preset";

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
`@adapttable/angular-aria/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/aria/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/aria accessibility filtering mobile-cards editing grouping columns pivot -->

**Accessibility**: move through the cells with the arrow keys

[![Angular Aria data table: the focus walks the cells while the page lists each screen reader announcement](https://adapttable-media.orwamahmoud.com/angular/aria/accessibility-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/accessibility/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Angular Aria data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/aria/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/filtering/)

**Mobile cards**: rows become cards on a phone

[![Angular Aria data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/aria/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/mobile-cards/)

**Editing**: double-click a cell, change it, undo it

[![Angular Aria data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/aria/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/editing/)

**Grouping**: fold the groups and change their order

[![Angular Aria data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/aria/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/grouping/)

**Columns**: hide a column, show it again, drag another one wider

[![Angular Aria data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/aria/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Angular Aria data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/aria/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/aria/pivot/)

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
import { editing, dirtyIndicators } from "@adapttable/angular-aria/editing";
import { filters } from "@adapttable/angular-aria/filters";
import { rowActions } from "@adapttable/angular-aria/row-actions";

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

## What Aria supplies

Each Angular Aria release requires the CDK release of the same version, so install the
two in one command and update them together.

Angular Aria is a headless behavior library, not a visual theme. This adapter
uses its actual toolbar directives for the pager, menu directives for context
and row-action menus, combobox/listbox directives for filter-tree choices,
and accordion directives for the advanced filter disclosure.

Aria does not supply standalone buttons, inputs, checkboxes or dialogs. Those
required slots are explicitly adapter-owned native HTML controls with this
adapter's neutral CSS. CDK provides connected filter/choice overlays and the
filter drawer's focus trap. Other dialog surfaces and their focus handling
remain adapter-owned. There are no Material visuals or cross-kit imports.
The binding retains table/grid navigation to avoid competing keyboard owners;
this adapter does not claim to apply Angular Aria's grid directive.

CSS custom properties prefixed `--adapt-aria-` theme the controls. Shared
`data-adapttable-part` attributes and `classNames` remain available.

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

The binding owns structural Chrome, localized labels and table state. This kit
fills required slots with the Aria composites and adapter-owned native controls
described above. Aria owns keyboard behavior inside its composites.
In particular, `CommandPaletteSlots.Surface` is required: its
`CommandPaletteSurfaceProps` supply the label, dismissal callback, class
and child template. The binding owns the palette's inner structure and
focus model; this adapter owns the actual dialog surface.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Angular **22**, with Angular Aria and CDK `^22.2.1`.
Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
