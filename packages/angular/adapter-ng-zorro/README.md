# @adapttable/ng-zorro

A data table for NG-ZORRO. Its tables, cards, inputs, selects, checkboxes, buttons
and overlays are `ng-zorro-antd` components, so it looks like the Ant Design app
around it and follows its theme.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/ng-zorro/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/ng-zorro tour -->

[![NG-ZORRO data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/)

<!-- /clips -->

```sh
npm install @adapttable/ng-zorro @adapttable/angular ng-zorro-antd@^22.1.1 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`.

Load NG-ZORRO's stylesheet and its language once: [Host setup](#host-setup).

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/ng-zorro";
import { standardFeatures } from "@adapttable/ng-zorro/preset";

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
`@adapttable/ng-zorro/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/ng-zorro/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/ng-zorro grouping mobile-cards filtering pivot editing columns -->

**Grouping**: fold the groups and change their order

[![NG-ZORRO data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/grouping/)

**Mobile cards**: rows become cards on a phone

[![NG-ZORRO data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/mobile-cards/)

**Filtering**: filter the rows, then remove the filter by its chip

[![NG-ZORRO data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/filtering/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![NG-ZORRO data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/pivot/)

**Editing**: double-click a cell, change it, undo it

[![NG-ZORRO data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/editing/)

**Columns**: hide a column, show it again, drag another one wider

[![NG-ZORRO data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/ng-zorro/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/columns/)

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
import { editing, dirtyIndicators } from "@adapttable/ng-zorro/editing";
import { filters } from "@adapttable/ng-zorro/filters";
import { rowActions } from "@adapttable/ng-zorro/row-actions";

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

The assistant is optional. `tableAssistant()` and `agentApproval()` from
`@adapttable/ng-zorro/assistant` compose the kit's cards, drawer, composer
and approval buttons. AI state and protocols remain in the separately
imported `@adapttable/ai-angular` and `@adapttable/ai` packages.

## Host setup

This kit targets Angular 22 and NG-ZORRO `^22.1.1`. Its peer dependencies are
`@angular/cdk`, `@angular/common`, `@angular/core`, `@angular/forms`,
`@angular/platform-browser`, `@angular/router` and `ng-zorro-antd`.

Load NG-ZORRO's global stylesheet once in the host application, for example
from its global CSS entry:

```css
@import "ng-zorro-antd/ng-zorro-antd.min.css";
```

Register NG-ZORRO's i18n in the bootstrap providers, or its pagination and
widget text falls back to Chinese (`zh_CN`):

```ts
import type { ApplicationConfig } from "@angular/core";
import { en_US, provideNzI18n } from "ng-zorro-antd/i18n";

export const appConfig: ApplicationConfig = {
  providers: [provideNzI18n(en_US)],
};
```

A table with NG-ZORRO is larger than the 1 MB that `ng new` allows a production
build; the
[Angular guide](https://adapttable.orwamahmoud.com/angular/getting-started/#bundle-budgets)
has the budget to set.

The kit does not inject a theme stylesheet or import another AdaptTable kit.
Use the host application's NG-ZORRO theme and the shared `classNames` hooks
for customization.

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

## Responsive layouts and rendering

With `cards()` from `/cards`, or with the preset, narrow screens use NG-ZORRO
cards; `forceMobile` selects them explicitly.
Cards retain selection, editing, row actions, tree/detail expansion,
reordering, pinned rows and virtualization. Summary rows remain read-only.
Labels come from `TableLabels`, and `dir="rtl"` also reaches portalled menus
and filter controls.

`renderCard` replaces a data card's field body while preserving its
interactive shell. Pass a `MobileCardRenderer` from `@adapttable/angular`:
an Angular template or standalone component receiving `MobileCardContext`.
Each `MobileCardField` supplies a `value` template and its `context`; render
them together with `NgTemplateOutlet` to retain the column's renderer and
composed editor. `renderRowActions` receives `RowActionsContext` on desktop
and cards; custom actions must preserve visibility, disabled state and the
supplied confirmation behavior.

`onRowClick` responds to a body click or Enter/Space when the row itself has
focus. Interactive children keep their own behavior; ArrowUp/ArrowDown move
between sibling rows with a roving Tab stop. Summary rows do not activate.

## Styling, overlays and feedback

`DataTableClassNames` describes the root `classNames` input. Its card,
checkbox, tree, row-action, reorder and structural-row hooks supplement the
shared shell `data-adapttable-part` and state attributes. `rowAppearance`
adds per-row/card classes, styles and heights. NG-ZORRO owns its component
internals; native-only unstyled-kit parts are not this kit's styling API.

`filters(defs, { mode: "popover" })` uses an anchored NG-ZORRO popover without a backdrop.
Escape and outside clicks close it, the trigger exposes `aria-expanded`, and
Escape restores trigger focus. Selecting an option inside a nested select
keeps the parent panel open; Escape closes the nested control first.
`filters(defs, { mode: "drawer" })` uses a real NG-ZORRO drawer and backdrop. The command
palette fills the binding's required Surface slot with an NG-ZORRO modal.

`isCellFlashing(rowId, columnKey)` marks desktop cells and the built-in mobile
value wrappers with `data-flash`. Custom card bodies own their wrappers.
`editing(saveCell, { onDirtyChange })` reports unsaved edits independently of
whether `dirtyIndicators()` is composed. The host's save or confirmation
clears them, never a timer.

## Kit boundary

The kit fills required Angular Chrome slots with NG-ZORRO controls and uses
the binding's `AdaptAttrs` target bridge for the underlying semantic table
and focusable controls. It preserves whole prop records, classes, ARIA,
events and refs instead of copying a subset onto a component wrapper.
There are no raw-control fallbacks and no dependency on the unstyled kit.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22. Packed releases are tested on Node 22.22.3 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
