# @adapttable/taiga-ui

A data table for Taiga UI 5. Its buttons, inputs, selects, dropdowns, drawers and
dialogs are Taiga's own, in a theme scoped to the table that leaves the rest of the
page as it is.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/taiga-ui/)** · **[All features](https://adapttable.orwamahmoud.com/angular/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/taiga-ui tour -->

[![Taiga UI data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/)

<!-- /clips -->

```sh
npm install @adapttable/taiga-ui @adapttable/angular @taiga-ui/core@^5.26.0 @taiga-ui/kit@^5.26.0 @taiga-ui/cdk@^5.26.0 @taiga-ui/i18n@^5.26.0 @taiga-ui/styles@^5.26.0 @taiga-ui/icons@^5.26.0 @taiga-ui/event-plugins@^5 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`.

Register `provideAdaptTaiga()` once and copy Taiga's icons into the build: [Setup](#setup) has both.

## Quickstart

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/taiga-ui";
import { standardFeatures } from "@adapttable/taiga-ui/preset";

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
`@adapttable/taiga-ui/filters`.

`data` holds rows in memory; `source` takes rows
[from a server](https://adapttable.orwamahmoud.com/angular/data-tiers/), such as `injectServerData`'s. The rows stay yours:
edits, additions, deletes and reorders call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/taiga-ui/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/taiga-ui filtering mobile-cards grouping columns editing pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Taiga UI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/filtering/)

**Mobile cards**: rows become cards on a phone

[![Taiga UI data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/mobile-cards/)

**Grouping**: fold the groups and change their order

[![Taiga UI data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/grouping/)

**Columns**: hide a column, show it again, drag another one wider

[![Taiga UI data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/columns/)

**Editing**: double-click a cell, change it, undo it

[![Taiga UI data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Taiga UI data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/angular/taiga-ui/pivot-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/pivot/)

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

Taiga controls fill the kit's feature slots while the Angular binding retains
localized labels, accessibility announcements, serialization and saved state.
Host callbacks own writes; omitting a feature does not create its controls.

## Setup

Keep `@taiga-ui/core`, `@taiga-ui/kit`, `@taiga-ui/cdk`, `@taiga-ui/i18n`,
`@taiga-ui/styles` and `@taiga-ui/icons` on one shared version, together with
their published peers; the styles package brings `@taiga-ui/design-tokens`
with it. Angular `common`, `core`, `forms`, `router`, `platform-browser`, and
`cdk` are required peers, and `ng new` installs all but the CDK. The kit's theme
ships compiled, so the build needs no Less.

Copy Taiga's icons into the build output, or configure Taiga's icon resolver:
add the second entry to `projects.<name>.architect.build.options.assets` in
`angular.json`:

```json
{
  "assets": [
    { "glob": "**/*", "input": "public" },
    {
      "glob": "**/*",
      "input": "node_modules/@taiga-ui/icons/src",
      "output": "assets/taiga-ui/icons"
    }
  ]
}
```

Register `provideAdaptTaiga()` from `@adapttable/taiga-ui` in your application's
bootstrap providers, and in the providers of a component test. It enables
Taiga's event plugins and stable options without
writing theme attributes to `document.body`, disabling scrollbars globally, or
adding document metadata. Use `AdaptTaigaRoot` for the scoped theme instead.

```ts
import type { ApplicationConfig } from "@angular/core";
import { provideAdaptTaiga } from "@adapttable/taiga-ui";

export const appConfig: ApplicationConfig = {
  providers: [provideAdaptTaiga()],
};
```

Register it at bootstrap only: route- or component-level providers fail with an
`NG0201` error and a blank page.

`AdaptDataTable` includes its own nested-safe Taiga root. An outer `AdaptTaigaRoot`
lets optional assistant windows, pivot panels, and other standalone slots share
one portal host and theme. It accepts projected children or a `content` template
for dynamic framework hosts. Set `theme` to `light` or `dark` and `dir` to `ltr`
or `rtl`; without an explicit theme, the wrapper follows the page: it is
dark under `data-theme="dark"` or the class `dark` on `<html>`.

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

## Native controls and overlays

- `TuiButton`, `TuiCheckbox`, `TuiInput`, `TuiTextarea`, and `TuiSelect` with
  `TuiDataList` fill the required Angular Chrome slots.
- `TuiDropdown` owns anchored menus and nonmodal filter popovers. It handles
  nested active zones, Escape, outside dismissal, focus, and stacking.
- `TuiPopup` and `TuiDrawer` provide the filter drawer and real backdrop; the
  adapter supplies localized headings and trapped keyboard focus.
- `TuiDialog` supplies the modal assistant sheet. `TuiSkeleton` supplies loading
  placeholders. Inputs and buttons retain their actual native-host references.
- The shared public `data-adapttable-part` and `classNames` contracts are
  preserved. Kit-owned internals use `data-taiga-part`; native-only fallback
  part names are intentionally not advertised as shared contracts.

## Theme isolation and responsive layouts

`AdaptTaigaRoot` uses Taiga's official `.taiga-ui-theme()` scoped Less mixin under
`[data-adapttable-taiga-root]`. It does not import a document-wide reset or apply
Taiga tokens to `:root`. Styles outside that wrapper are unaffected when switching
kits. Portal content is rendered beneath the owning Taiga root. Table styling
uses token colors, logical directions, density spacing, bounded overflow, and
the Angular desktop/mobile-card structure. Consumers may override public classes.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/angular/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/angular/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/angular/building-an-adapter/)

Requires Angular **22**, with Taiga UI `^5.26.0`.
Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
