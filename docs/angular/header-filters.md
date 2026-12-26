# Angular header filters

`headerFilters()` puts a filter funnel beside each filterable column title.
Each funnel edits the same state as the Filters panel; it does not create a
second predicate or a second URL representation.

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { filters } from "@adapttable/angular-unstyled/filters";
import { headerFilters } from "@adapttable/angular-unstyled/header-filters";

interface Person {
  id: string;
  name: string;
  active: boolean;
}

@Component({
  selector: "app-header-filters",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  `,
})
export class HeaderFilters {
  readonly rows: Person[] = [
    { id: "ada", name: "Ada", active: true },
    { id: "grace", name: "Grace", active: false },
  ];
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", filter: "text" },
    { key: "active", filter: "boolean" },
  ];
  readonly rowKey = (row: Person) => row.id;
  readonly features = [
    urlState({ key: "people" }),
    filters<Person>(),
    headerFilters({ closeOnSelect: true }),
  ];
}
```

Use matching `@adapttable/ng-zorro` imports for its controls.
See [getting started](./getting-started.md) for installation.

## Placement and dismissal

Only columns with resolved definitions receive a funnel. A standalone
definition can use `column` to target a different column key. Header
controls read the same choice lists and custom-type registry as the main
form, so server-backed lists still need explicit options or a loader.

By default a header filter stays open while it is edited. Pass
`headerFilters({ closeOnSelect: true })` to dismiss after a
completed single-control write. Multi-value and range editing retain the
space needed to finish the selection. Escape and outside presses dismiss
the overlay. NG-ZORRO's nested choice overlays are treated as part of the
filter interaction.

Each funnel is a button a screen reader announces with the table's `filters`
label and the filter's own, for example "Filters: Name", and its overlay
carries the same name. The column's sort button is announced as "Sort by: Name".

Composing both features keeps the toolbar Filters button and the Advanced
tree. The toolbar form leaves the simple field list to the headers while the
table draws them; `filters(defs, { fields: true })` keeps the list in the panel
as well. Mobile cards have no column-header funnels, so their panel holds the
fields beside the builder.

When a search or filter hides every row, the header stays with the open
overlay, its field and the focus, and the empty view with its "Clear all"
stands below it, in the place of the rows. The header stays too while a source
loads the rows of a changed filter, with the loading view, or your `#loading`
template, below it. A first load, and a table with no data at all, show their
view alone.

## A compact row in a custom table

The same secondary entry exports `AdaptFilterHeaderRow` and
`AdaptFilterHeaderControl`. These are for a host-built header, rather than
another shell input. The row requires `columns`, `defs`, `source` and fully
resolved `labels`; optional `registry`, leading-column flags, column-window
spacers and sticky/pinning callbacks keep its cells aligned with the header.
The single control requires one definition, a source and resolved labels.

Put the row on the table's head, with your own header row inside it:

```html
<thead
  adaptFilterHeaderRow
  [columns]="columns"
  [defs]="defs"
  [source]="source"
  [labels]="labels"
>
  <tr>
    <th scope="col">Name</th>
  </tr>
</thead>
```

The `<adapt-filter-header-row>` tag inside a `<thead>` draws the same row in an
application that renders in the browser only. A page the server renders needs
the attribute, because a browser moves an unknown tag out of a table while it
reads the HTML.

These controls are Angular standalone components with property-bound inputs.
The headless binding's `AdaptFilterHeaderChrome` takes required kit slots;
it does not supply native controls for a themed adapter. See
[building an adapter](./building-an-adapter.md).

Filter values and operators persist through [URL state](./url-state.md) and
[saved views](./saved-views.md). Pass `[labels]` for translated names and
`dir="rtl"` for the table's reading direction. Bind a new feature list to
change them; unchanged features keep their state.
