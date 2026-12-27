# NG-ZORRO Angular table

`@adapttable/ng-zorro` draws AdaptTable's Angular binding with NG-ZORRO
components: tables, cards, inputs, selects, checkboxes, buttons and overlays. The
binding owns state, structure, keyboard behaviour and labels.

## Install

```bash
npm install @adapttable/ng-zorro @adapttable/angular ng-zorro-antd@^22.1.1 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`. The kit is available on
npm, and targets Angular 22 and NG-ZORRO `^22.1.1`.

## Application setup

Load NG-ZORRO's stylesheet once, from the application's global CSS:

```css
@import "ng-zorro-antd/ng-zorro-antd.min.css";
```

Register NG-ZORRO's language in the bootstrap providers. Without it, the text of
its pagination and widgets is Chinese:

```ts
import type { ApplicationConfig } from "@angular/core";
import { en_US, provideNzI18n } from "ng-zorro-antd/i18n";

export const appConfig: ApplicationConfig = {
  providers: [provideNzI18n(en_US)],
};
```

A production build with NG-ZORRO is larger than the 1 MB that `ng new` allows.
[Bundle budgets](./getting-started.md#bundle-budgets) has the value to set.

## Minimal table

```ts
import { Component } from "@angular/core";
import { AdaptCellTemplate, type ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/ng-zorro";
import { cellNavigation } from "@adapttable/ng-zorro/cell-navigation";
import { selection } from "@adapttable/ng-zorro/selection";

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

The table uses your NG-ZORRO theme. `classNames` styles the card and row parts
it names, and every part has a `data-adapttable-part` name for your CSS.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/).

<!-- kit-clips: angular/ng-zorro -->

## Try it

[Live demo](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/), with a
page for each feature.
