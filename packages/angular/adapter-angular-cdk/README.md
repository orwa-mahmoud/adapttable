# @adapttable/angular-cdk

<!-- clips: angular/angular-cdk tour -->

[![Angular CDK data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/)

<!-- /clips -->

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

An Angular 22 adapter using MIT-licensed `@angular/cdk` `^22.2.1`.

Available on npm. Install a compatible binding and kit release together; their
versions are independent and the kit declares its binding/core dependencies.

CDK is headless: this adapter supplies neutral native HTML controls enhanced
with CDK FocusMonitor, connected overlays, menu behavior and focus traps.
The adapter owns its theme; no Angular Material components or visuals are used.
The Angular binding owns structural Chrome and behavior models.

## Installation and styles

Install the kit and its native peers in an Angular 22 app:

```sh
npm install @adapttable/angular-cdk @adapttable/angular @angular/cdk@^22.2.1
```

With pnpm, write `pnpm add` in place of `npm install`. The kit also uses Angular Forms and RxJS, which `ng new`
installs.

For local source development, link `@adapttable/angular-cdk@workspace:*` and
`@adapttable/angular@workspace:*` from this monorepo. The host must also
provide compatible Angular 22 `common`, `core` and `platform-browser` peers.
AdaptTable package versions are independent; the adapter resolves its exact
binding/core dependencies.

Load these styles in this order in the application's global stylesheet,
`src/styles.css`:

```css
@import "@angular/cdk/overlay-prebuilt.css";
@import "@adapttable/angular-cdk/styles.css";
```

No fonts, icons, assets or license keys are required. The neutral stylesheet
exposes `--adapt-cdk-accent`, `--adapt-cdk-border`, `--adapt-cdk-background`
and `--adapt-cdk-color`. All shared public part attributes and class hooks remain.

## Usage

```ts
import { Component } from "@angular/core";
import { AdaptCellTemplate, type ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-cdk";
import { cellNavigation } from "@adapttable/angular-cdk/cell-navigation";
import { selection } from "@adapttable/angular-cdk/selection";

interface Person {
  id: string;
  name: string;
  age: number;
}

@Component({
  selector: "people-table",
  imports: [AdaptDataTable, AdaptCellTemplate],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
      tableLabel="People"
    >
      <ng-template adaptCellTemplate="name" let-value="value">
        <strong>{{ value }}</strong>
      </ng-template>
    </adapt-data-table>
  `,
})
export class PeopleTable {
  readonly people: Person[] = [];
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", sortable: true },
    { key: "age", sortable: true },
  ];
  readonly rowKey = (row: Person) => row.id;
  readonly features = [selection(), cellNavigation()];
}
```

Use `data` for in-memory rows, or a prebuilt `source` — `injectServerData`'s
for host-fetched server pages. The table never owns the
rows: edits, additions, deletes and reorders call the host.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/angular-cdk/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/angular-cdk filtering grouping editing columns pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Angular CDK data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/filtering/)

**Grouping**: fold the groups and change their order

[![Angular CDK data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/grouping/)

**Editing**: double-click a cell, change it, undo it

[![Angular CDK data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/editing/)

**Columns**: hide a column, show it again, drag another one wider

[![Angular CDK data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Angular CDK data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/angular-cdk/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/angular-cdk/pivot/)

<!-- /clips -->

## Features

Import a feature from its own secondary entry and compose it through the
`features` input. The implemented surface includes:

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
- **Angular SSR and hydration** with deterministic initial data.
  React Server Components are a React-only integration, not an Angular feature
- **Optional assistant and approval controls** on `/assistant`, backed by the
  separately imported AI bindings

For example:

```ts
import { editing, dirtyIndicators } from "@adapttable/angular-cdk/editing";
import { filters } from "@adapttable/angular-cdk/filters";
import { rowActions } from "@adapttable/angular-cdk/row-actions";

const features = [
  filters(),
  editing(saveCell, { onDirtyChange: showUnsavedCount }),
  dirtyIndicators(),
  rowActions(actions, { layout: "menu" }),
];
```

Individual kit subpaths export each feature factory. `/preset` exports
`standardFeatures()`: columns menu, resizing, fitting, density, CSV export, keyboard Find,
fullscreen, multi-sort, header filters and status bar, with grouping, bulk actions, filters and saved views
included when their options are supplied. Import individual entries when
controlling bundle cost. See the
[Angular feature guide](https://adapttable.orwamahmoud.com/angular/features/)
for the complete entrypoint list and composition rules.

## Mobile cards and custom renderers

The same table switches to cards on narrow screens; `forceMobile` can select
that layout explicitly. Cards retain selection, editable fields, row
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

The binding owns structural Chrome, localized labels, focus and keyboard
behavior. This kit fills every required control slot with native HTML.
In particular, `CommandPaletteSlots.Surface` is required: its
`CommandPaletteSurfaceProps` supply the label, dismissal callback, class
and child template. The binding owns the palette's inner structure and
focus model; CDK owns overlay placement and the adapter supplies the modal surface.

## CDK integration and verification

Filters and toolbar disclosures use backdrop-free CDK connected overlays.
Row action menus use CDK Menu; filter drawers, the command palette and modal
assistant use CDK overlays with blocking backdrops and focus traps. The
nonmodal assistant window remains an in-flow dialog. Escape, outside presses,
RTL placement, responsive cards and host callbacks retain their binding contracts.

The package includes behavior fixtures and dedicated CDK overlay and control
fixtures.
