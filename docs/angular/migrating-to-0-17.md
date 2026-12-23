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

```html
<adapt-data-table [features]="features" [defaultColumnLayout]="layout" />
```
