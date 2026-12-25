# @adapttable/spartan

<!-- clips: angular/spartan tour -->

[![Spartan data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/angular/spartan/tour-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/)

<!-- /clips -->

Requires Node.js **22.22.3+ on Node 22, 24.15.0+ on Node 24, or Node 26+**, matching Angular 22.

Angular DataTable with Spartan Brain controls and a package-owned Helm styling
layer.

Available on npm. Install a compatible binding and kit release together; their
versions are independent and the kit declares its binding/core dependencies.

## Integration boundary

- `@adapttable/angular` owns state, feature controllers and structural Chrome.
- `@spartan-ng/brain` owns accessible control behavior, overlay placement,
  dismissal, focus trapping and focus restoration.
- This package owns its adapted Helm source and plain-CSS styles. Applications
  do not generate a second Helm copy or provide imports using app-local aliases.
- Supported customization uses `data-adapttable-part`, documented `classNames`,
  slot overrides and the `--at-spartan-*` CSS variables. The `data-spartan-part`
  attributes identify private Helm internals, not cross-kit part contracts. `ɵ`-prefixed exports
  are package-internal links between secondary entries, not application APIs.
- Brain upgrades are explicit dependency changes. Review upstream release notes,
  compare the owned Helm layer, then rerun control, overlay, conformance, SSR,
  accessibility and browser checks. Upgrading an application's generated Helm
  components does not modify this table.

## Compatibility

Verified 2026-10-02: Spartan Brain `1.5.0` declares Angular, Forms, Common and
CDK peers `>=21.0.0 <23.0.0`. AdaptTable targets Angular 22. The original Spartan
1.0 release also accepts Angular 22. See the official
[version support](https://www.spartan.ng/documentation/version-support) and
[installation](https://www.spartan.ng/documentation/installation) documentation.

The host needs Angular 22, `@spartan-ng/brain`, Angular CDK and Forms, and
RxJS; `ng new` installs Forms and RxJS. Brain lists Tailwind CSS and
`tw-animate-css` as its own peers; the table's styles use neither. Brain's Luxon
peer is optional and only needed for its Luxon integration.

Install the kit and its native peers in an Angular 22 app:

```sh
npm install @adapttable/spartan @adapttable/angular @spartan-ng/brain@^1.5.0 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`.

For local source development, link `@adapttable/spartan@workspace:*` and
`@adapttable/angular@workspace:*` from this monorepo. AdaptTable package
versions are independent; the adapter resolves its exact binding/core dependencies.

## Styles

Import the kit stylesheet in the application's global stylesheet,
`src/styles.css`:

```css
@import "@angular/cdk/overlay-prebuilt.css";
@import "@adapttable/spartan/styles.css";
```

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

## Basic table

```ts
import { Component } from "@angular/core";
import { AdaptDataTable } from "@adapttable/spartan";
import { filters } from "@adapttable/spartan/filters";

@Component({
  selector: "people-table",
  imports: [AdaptDataTable],
  template: `<adapt-data-table
    [data]="people"
    [columns]="columns"
    [rowKey]="rowKey"
    [features]="features"
    [urlSync]="false"
  />`,
})
export class PeopleTable {
  readonly people = [{ id: "1", name: "Ada" }];
  readonly columns = [{ key: "name" }];
  readonly rowKey = (row: { id: string }) => row.id;
  readonly features = [filters([{ key: "name", type: "text" }])];
}
```

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/angular/spartan/#every-feature-recorded) plays a clip of every feature.

<!-- clips: angular/spartan filtering grouping editing columns pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Spartan data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/angular/spartan/filtering-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/filtering/)

**Grouping**: fold the groups and change their order

[![Spartan data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/spartan/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/grouping/)

**Editing**: double-click a cell, change it, undo it

[![Spartan data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/angular/spartan/editing-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/editing/)

**Columns**: hide a column, show it again, drag another one wider

[![Spartan data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/angular/spartan/columns-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/spartan/columns/)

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
- **Angular SSR and hydration** with deterministic initial data.
  React Server Components are a React-only integration, not an Angular feature
- **Optional assistant and approval controls** on `/assistant`, backed by the
  separately imported AI bindings

Desktop tables retain semantic table markup. `forceMobile` or the responsive
breakpoint switches to the binding's card presentation with labelled fields,
selection and row actions. `dir="rtl"` uses logical placement and styling.
Density, filtering, selection and other query state keep the Angular binding's
URL/Saved Views behavior. The host still owns data and receives every mutation.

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
