# Migrate Angular tables to 0.17

`@adapttable/angular` 0.17 changes three things: a passed column layout is
applied by a layout feature, header filters own the filter fields, and the
Columns menu marks its state with `data-active`. Kits have version numbers of
their own; the release that depends on the 0.17 binding has all three.

## Add the feature that applies a column layout

A kit table applies the hidden columns, order, pins and widths of
`[columnLayout]` or `[defaultColumnLayout]` when one of these features is
composed: `columnLayout()`, `columnMenu()`, `resizableColumns()`,
`fitColumns()`, `collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`.
A table with none of them draws its declared columns under the layout's display
names, and says so in development. `injectDataTable` applies the layout it is
given, with no feature.

```bash
npx @adapttable/cli migrate-column-layout src
```

The command adds `columnLayout()` to each table that passes a layout and has no
such feature, in components with an inline template or a template file. It draws
no control, so the table looks as it did. Each table of a component is read on its
own. A table whose features the command cannot find is listed with its file, its
line and the reason, and `--check` lists the changes without
writing them. It does not see a table in a file that imports nothing from a kit,
in a template file it cannot read, or in a template joined from several strings.

```diff
+ import { columnLayout } from "@adapttable/angular-unstyled/column-layout";

- readonly features = [selection()];
+ readonly features = [columnLayout(), selection()];
```

The migrated component:

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { columnLayout } from "@adapttable/angular-unstyled/column-layout";
import { selection } from "@adapttable/angular-unstyled/selection";

interface Person {
  id: string;
  name: string;
  notes: string;
}

@Component({
  selector: "app-people",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
      [defaultColumnLayout]="layout"
    />
  `,
})
export class PeopleComponent {
  readonly people: Person[] = [{ id: "ada", name: "Ada", notes: "Remote" }];
  readonly columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "notes" }];
  readonly rowKey = (person: Person) => person.id;
  readonly features = [columnLayout(), selection()];
  readonly layout = { hidden: ["notes"] };
}
```

## Keep the filter fields in the panel

In a desktop table that composes `filters()` and `headerFilters()`, the filters
panel holds the AND/OR builder and leaves the fields to the column headers. Phone
cards keep the fields in the panel. `fields: true` draws them in the panel on
desktop as well:

```diff
- readonly features = [filters<Person>(defs), headerFilters()];
+ readonly features = [filters<Person>(defs, { fields: true }), headerFilters()];
```

## Style the Columns menu by its state

The show and pin buttons of the Columns menu say what a press does in their name
and carry no `aria-pressed`. A stylesheet that marks them reads `data-active`:

```diff
- [data-adapttable-part="column-menu-item"] button[aria-pressed="true"] {
+ [data-adapttable-part="column-menu-item"] button[data-active] {
    color: rebeccapurple;
  }
```
