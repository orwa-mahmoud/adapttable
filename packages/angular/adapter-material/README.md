# @adapttable/angular-material

A data table for Angular Material. Its fields, selects, checkboxes, chips, cards,
menus and dialogs are Material's own, so it follows your theme, your typography and
your density.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/material/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/material/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/material tour -->

[![Angular Material data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/material/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/)

<!-- /clips -->

```sh
npm install @adapttable/angular-material @adapttable/angular @angular/material@^22.2.1 @angular/cdk@^22.2.1
```

With pnpm, write `pnpm add` in place of `npm install`.

The table uses your Material theme and one stylesheet: [Styling](#styling) has both.

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-material";
import { standardFeatures } from "@adapttable/angular-material/preset";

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
`@adapttable/angular-material/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/material/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/material filtering mobile-cards editing grouping columns pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Angular Material data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/material/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/filtering/)

**Mobile cards**: rows become cards on a phone

[![Angular Material data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/material/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/mobile-cards/)

**Editing**: double-click a cell, change it, undo it

[![Angular Material data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/material/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/editing/)

**Grouping**: fold the groups and change their order

[![Angular Material data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/material/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/grouping/)

**Columns**: hide a column, show it again, drag another one wider

[![Angular Material data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/material/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Angular Material data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/material/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/pivot/)

<!-- /clips -->

## Features

Each feature is an import from its own entry and one item in the table's
`features`:

- Global search, sorting, multi-sort, pagination, frontend and remote data,
  infinite loading, status and error states, URL-synced query state
- Filtering with text, boolean, choice, multi-choice, checklist, number/date
  range and custom filter types; nested AND/OR filter tree, header filters,
  removable chips and saved views
- Host-drawn controls with `injectFilter`, `injectSort` and `injectSearch` from `@adapttable/angular/features`; a filter marked `external` leaves the built-in filter UI
- Custom layouts with `views()` and template modes: your own list or grid in place of the body, with keyboard navigation, an active row and windowing
- Column management: visibility, ordering, pinning, resizing, fit-to-content,
  header rename, collapsible column groups and whole-column selection
- Row selection, bulk actions, row actions, row expansion, nested tables,
  row reorder, move confirmation, row pinning and pinned summary rows
- Inline cell editing, row and batch editing; boolean, text, number, date and
  select editors; validation, dirty/save/conflict state, undo/redo, keyboard navigation, paste,
  range selection and fill; writes go through the existing host callbacks
- Grouping, aggregation, grouping panel, pivot configuration and pivot tables;
  tree data, row/column virtualization, cell spanning, full-width/separator rows,
  conditional row styling and row heights
- CSV/XLSX/PDF export, print layout and view controls: fullscreen, density,
  find-in-table, command palette, context menu, side panels and selection/status
  statistics
- Responsive mobile cards, custom cell/card/action templates and component
  renderers, all bundled locales, RTL, accessible labels and announcements
- Optional `/assistant` controls, agent approval, dictation-language selection
  and example menus using the separately imported AI bindings
- Spreadsheet formula engine and sparkline integration through the Angular
  binding, SSR and hydration
- Feature composition through individual subpaths and `standardFeatures()`

## Compatibility

The kit targets Angular **22**, Angular Material `^22.2.1` and CDK `^22.2.1`.
Each Material release requires the CDK release of the same version, so install
the two in one command and update them together; AdaptTable packages have
independent versions.

Use Angular **22.1 or newer**. Angular Forms 22.0 lacks the `isFieldTree` export
that Material imports from `@angular/forms/signals`, and the peer ranges do not
reject that combination during installation. On Angular 22.0, update the
framework first with `ng update @angular/core @angular/cli`.

The host must also provide compatible `@angular/common`, `@angular/core`,
`@angular/forms`, `@angular/platform-browser` and `rxjs` peers. Use the host's
existing Angular application setup; this adapter does not install a second
Angular runtime or import another adapter.

## Styling

`mat.theme` is Sass, and `ng new` writes `src/styles.css`. Rename that file to
`src/styles.scss` and change `"styles": ["src/styles.css"]` to
`["src/styles.scss"]` in `angular.json`, or create the application with
`ng new --style=scss`. The theme and the kit's structural styles then go in
that one file, the imports first:

```scss
@use "@angular/material" as mat;
@import "@angular/cdk/overlay-prebuilt.css";
@import "@adapttable/angular-material/styles.css";

html {
  @include mat.theme(
    (
      color: (
        theme-type: light,
        primary: mat.$azure-palette,
      ),
      typography: (
        plain-family: (
          Roboto,
          sans-serif,
        ),
      ),
      density: 0,
    )
  );
}

html.dark {
  @include mat.theme(
    (
      color: (
        theme-type: dark,
        primary: mat.$azure-palette,
      ),
    )
  );
}
```

The kit
styles are scoped to `.adapt-material` and `.adapt-material-overlay`; they do
not reset the page or choose a global theme. For locally scoped themes, include
`.adapt-material-overlay` in the same theme because Material/CDK portals mount
outside the table. The showcase demonstrates isolated light/dark themes.

Use Material's density theme configuration to change control density. The
table's `density` input also adjusts cell spacing. `classNames` hooks remain
available for application-specific customization.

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

## Native component mapping

- Buttons: `MatButton`; text, number, date and search fields: `MatInput` in
  `MatFormField`; native choice controls: Material's `matNativeControl` in
  `MatFormField`; multi-choice header controls: `MatSelect`
- Selection and boolean controls: `MatCheckbox`, with binding refs and semantic
  part names attached to the real input; the AND/OR filter
  builder: `MatExpansionPanel`
- Progress, hints and marks: `MatProgressBar`, `MatProgressSpinner`, `MatTooltip`
  and `MatDivider`; the number of active filters reads Material's badge tokens
- Active-filter tokens: `MatChip`; mobile rows and assistant panels: `MatCard`
- Row-action and assistant-example menus: `MatMenu`; filter cards, column/view
  controls, header filters, context and row-move menus: CDK connected overlays
  containing Material surfaces
- Filter drawer, command palette and assistant sheet: `MatDialog`, with its
  native backdrop, focus containment, Escape handling and opener restoration

Structural HTML tables retain the binding's semantic table/grid contract,
virtual rows, pinned cells and feature slots. Replacing the engine with a
second `MatTableDataSource` would duplicate sorting/filtering state, so it is
not used. Material themes provide colors, typography and interactive controls.

Filter popovers intentionally have **no backdrop**. They dismiss on outside
click and Escape, restoring the trigger on Escape. Modal drawers have a real
Material backdrop. RTL reaches the overlay content and positioning. Mobile
cards preserve the editing, selection, detail, tree and action shell when a
custom body renderer is supplied.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
