# @adapttable/spartan

A data table for Spartan. Spartan Brain runs the controls, the popovers and the
dialogs, and the package brings its own Helm styling as plain CSS: no Tailwind build,
and no components to generate.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/spartan/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/spartan/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/spartan tour -->

[![Spartan data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/spartan/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/)

<!-- /clips -->

```sh
npm install @adapttable/spartan @adapttable/angular @spartan-ng/brain@^1.5.0 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`.

Load the styles once, in the application's global stylesheet, `src/styles.css`:

```css
@import "@angular/cdk/overlay-prebuilt.css";
@import "@adapttable/spartan/styles.css";
```

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/spartan";
import { standardFeatures } from "@adapttable/spartan/preset";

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
`@adapttable/spartan/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/spartan/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/spartan columns mobile-cards editing filtering grouping pivot -->

**Columns**: hide a column, show it again, drag another one wider

[![Spartan data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/spartan/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/columns/)

**Mobile cards**: rows become cards on a phone

[![Spartan data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/spartan/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/mobile-cards/)

**Editing**: double-click a cell, change it, undo it

[![Spartan data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/spartan/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/editing/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Spartan data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/spartan/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/filtering/)

**Grouping**: fold the groups and change their order

[![Spartan data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/spartan/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/grouping/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Spartan data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/spartan/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/pivot/)

<!-- /clips -->

## Features

- **Feature composition** through individual kit subpaths and
  `standardFeatures()`; import only the behavior you need
- **Global search, sorting and pagination** for in-memory or host-fetched rows,
  with URL-synced state and mobile infinite scrolling
- **Filtering** with an AND/OR filter tree, header filters, custom filter types,
  removable chips and saved views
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
  row and column spanning, full-width and separator rows, conditional row styling
  and heights
- **Grouping, aggregation and pivot**, tree data and row/column virtualization
- **Spreadsheet formula engine and sparkline columns** through the Angular
  binding's formula and sparkline entries
- **CSV and XLSX export**, PDF export and print layout, with optional custom
  writers and host print callbacks
- **Command palette and view controls**: find-in-table, context menus, side
  panel, density, fullscreen and status bar
- **Responsive mobile cards**, shared localized labels and RTL support;
  custom card renderers retain the selection, editing and action shell
- **Angular SSR and hydration** with deterministic initial data
- **Optional assistant and approval controls** on `/assistant`, backed by the
  separately imported AI bindings

Desktop tables retain semantic table markup. With `cards()` from
`/cards`, or with the preset, a narrow screen or `forceMobile` switches to cards with labelled fields,
selection and row actions. `dir="rtl"` uses logical placement and styling.
Density, filtering, selection and other query state keep the Angular binding's
URL/Saved Views behavior. The host still owns data and receives every mutation.

## Compatibility

The kit needs Angular 22, `@spartan-ng/brain`, Angular CDK and Forms, and RxJS;
`ng new` installs Forms and RxJS. Brain lists Tailwind CSS and `tw-animate-css` as its
own peers; the table's styles use neither. Brain's Luxon peer is optional and only
needed for its Luxon integration. See Spartan's
[version support](https://www.spartan.ng/documentation/version-support) and
[installation](https://www.spartan.ng/documentation/installation) pages.

## Styles

The kit's stylesheet is plain, kit-scoped CSS: no Tailwind pipeline, cascade
layer, or host theme variables required (an SCSS entry works too), and it
emits no global element resets. Do not load a second global Spartan theme
stylesheet just for the table.

Each table and portal surface owns `data-adapttable-kit="spartan"`. Theme rules
are scoped to that marker and class names are prefixed `at-spartan-`.
The `.dark` or `[data-theme="dark"]` ancestor convention applies to overlays as
well; put the theme on the document element when using CDK portals. Override
`--at-spartan-background`, `--at-spartan-foreground`, `--at-spartan-muted`,
`--at-spartan-muted-foreground`, `--at-spartan-border`, `--at-spartan-primary`,
`--at-spartan-primary-foreground`, `--at-spartan-ring`, `--at-spartan-radius`,
and `--at-spartan-cell-padding` on the kit marker to customize its theme.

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

## Control mapping

- Buttons: Brain Button with owned Helm styling.
- Text, date, number and textarea inputs: Brain Input with Helm styling.
- Selects: owned Helm native-select variant, Brain field accessibility and
  platform option semantics, including multi-select editing.
- Checkboxes: Brain Checkbox, including mixed selection state and label wiring.
- Filter popover, column/view menus, row actions and header filters: Brain
  Popover. Popovers have no backdrop and close on Escape or outside press.
- Filter drawer, command palette and modal assistant: Brain Dialog. Modal
  overlays use a real backdrop, focus containment and focus restoration.
- Advanced filter section: Brain Collapsible.
- Floating assistant: nonmodal Helm surface positioned by the binding's Chrome.

The table labels come from the binding's localization contract. Accessible
names, live announcements, keyboard editing/navigation and focus refs remain
connected to those models. Upstream MIT notices are included in `NOTICE`.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
