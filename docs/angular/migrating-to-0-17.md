# Migrate Angular tables to 0.17

`@adapttable/angular` 0.17 changes one thing: a passed column layout is applied
by a layout feature. Kits have version numbers of their own; the release that
depends on the 0.17 binding has the change.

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
no control, so the table looks as it did. A table whose features the command
cannot find is listed with its line, and `--check` lists the changes without
writing them.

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
