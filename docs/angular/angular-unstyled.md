# Unstyled Angular table

`@adapttable/angular-unstyled` draws AdaptTable's Angular binding with native
HTML and ships no theme. Style the parts with `classNames`, or with CSS that
selects their `data-adapttable-part` names.

## Install

```bash
npm install @adapttable/angular-unstyled @adapttable/angular
```

With pnpm, write `pnpm add` in place of `npm install`. The kit is available on
npm, with no UI library to set up and no provider to add.

## Minimal table

```ts
import { Component } from "@angular/core";
import { AdaptCellTemplate, type ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { selection } from "@adapttable/angular-unstyled/selection";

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

Pass `data` for rows in memory, or a `source` such as `injectServerData`'s for
pages from a server. Import each feature from its own entry and add it to
`features`: the [Angular feature guide](./features.md) covers composition.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/angular/demo/unstyled/).

<!-- kit-clips: angular/unstyled -->

## Try it

[Live demo](https://adapttable.orwamahmoud.com/angular/demo/unstyled/), with a
page for each feature.
