# Build an Angular data table with signals

AdaptTable combines a headless Angular binding with a kit that draws the
controls. Start with `AdaptDataTable`, an array of rows, column definitions and
a stable row key. Add feature imports when the table needs them.

Upgrading an existing binding? Read the [0.5 migration guide](migrating-to-0-5.md)
before changing imports. The new entry paths require the 0.5 release.

## Install an Angular table package

Inside an existing Angular application, choose one kit. For native HTML
controls that you style yourself:

```sh
npm install @adapttable/angular-unstyled @adapttable/angular
```

For an Angular 22 application using NG-ZORRO:

```sh
npm install @adapttable/ng-zorro @adapttable/angular ng-zorro-antd@^22.1.1 @angular/cdk@^22 @angular/forms@^22 @angular/router@^22
```

Keep the host's Angular packages on compatible versions. The NG-ZORRO kit
also requires Angular Common, Core and Platform Browser 22, normally already
present in an Angular 22 application. Use Node `^22.22.3`, `^24.15.0` or
`>=26.0.0` for the Angular 22 setup. The native kit and binding also support
Angular 20 and 21; use the Node version supported by your Angular release.

For optional AI table sessions, assistants and speech bindings, add:

```sh
npm install @adapttable/ai-angular @adapttable/ai
```

The binding supports Angular 20, 21 and 22. NG-ZORRO's kit targets Angular 22
and NG-ZORRO 22.1.1, including its Angular CDK, Common, Core, Forms,
Platform Browser and Router peers. Load NG-ZORRO's theme once in the host's
global stylesheet:

```css
@import "ng-zorro-antd/ng-zorro-antd.min.css";
```

Register NG-ZORRO's i18n in your bootstrap providers, or its pagination and
widget text falls back to Chinese (`zh_CN`):

```ts
import type { ApplicationConfig } from "@angular/core";
import { en_US, provideNzI18n } from "ng-zorro-antd/i18n";

export const appConfig: ApplicationConfig = {
  providers: [provideNzI18n(en_US)],
};
```

The native kit does not supply a theme stylesheet.

## Production builds

Build an Angular CLI app with `ng build --configuration production` and
keep script and style optimization enabled. Serve the generated JavaScript
and CSS with Brotli where your host supports it, with gzip for clients that
request it. Configure the host to send the negotiated `Content-Encoding`
and `Vary: Accept-Encoding`. See the [Angular build guide](https://angular.dev/tools/cli/build)
and [HTTP compression guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression).

In the 4.3.0 Angular CDK showcase with 100 rows and 10 columns, Vite 8's
esbuild and Oxc minifiers produced 744 and 727 KiB of initial JavaScript
transfer with gzip. Serving the same Oxc build with Brotli brought it to
635 KiB. Across five cold runs per configuration in Chromium (4× CPU
slowdown, 100 ms latency, 180 KiB/s download), that encoding change moved
the median first usable rows from 6.94 to 6.44 s on desktop and 7.04 to
6.60 s on mobile. These measurements include the showcase and its UI kit.

## Published Angular kits

All nine Angular kits are available on npm. The additional native choices are
[Angular Material](material.md), [ng-bootstrap](ng-bootstrap.md),
[Spartan](spartan.md), [Taiga UI](taiga-ui.md), [Angular Aria](aria.md),
[Angular CDK](angular-cdk.md) and [ngx-bootstrap](ngx-bootstrap.md).

Each kit guide includes its registry command, Angular 22 peers, provider setup,
styling and assets. Their local showcase routes are `/material/`,
`/ng-bootstrap/`, `/spartan/`, `/taiga-ui/`, `/aria/`, `/angular-cdk/` and
`/ngx-bootstrap/`. ngx-bootstrap also has a
[documented upstream pre-hydration pagination replay limitation](ngx-bootstrap.md#known-upstream-event-replay-limitation).

## Choose a kit

- `@adapttable/angular-unstyled` uses native HTML. Supply your own CSS or
  Tailwind classes
- `@adapttable/ng-zorro` uses NG-ZORRO controls, cards and overlays
- The seven kits linked above add Material, Bootstrap, Spartan, Taiga UI,
  Angular Aria and CDK presentation choices with their own setup requirements
- `@adapttable/angular` supplies signals, column types and structural Chrome
  for any Angular kit or your own renderer

The Angular binding, all nine kits and the optional AI binding are available
on npm. When upgrading from before the 0.5 import reorganization, follow the
[migration guide](./migrating-to-0-5.md) for the canonical entry points.
Package versions are independent; each kit declares its compatible binding and
engine dependencies. Do not force core, binding and kit to share a version.

## Run the Angular examples from source

To explore all features together, run the repository showcase. From a clone
of this repository, use a Node version listed above for Angular 22 and the
package manager version declared in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm --filter @adapttable/showcase dev
```

Open the local address printed by Vite and navigate to `/unstyled/` for the
unstyled kit or `/ng-zorro/` for NG-ZORRO. The local showcase serves its HTML
entries directly; the published website adds the `/angular/demo/` prefix.
The source checkout resolves workspace dependencies. Use the npm commands
above when adding a table to your own application.

Try the hosted [unstyled Angular table](https://adapttable.orwamahmoud.com/angular/demo/unstyled/)
or [NG-ZORRO table](https://adapttable.orwamahmoud.com/angular/demo/ng-zorro/)
without a local install.

## A standalone table

```ts
import { Component, signal } from "@angular/core";
import { AdaptCellTemplate, type ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";

interface Person {
  id: string;
  name: string;
  age: number;
}

@Component({
  selector: "people-table",
  standalone: true,
  imports: [AdaptDataTable, AdaptCellTemplate],
  template: `
    <adapt-data-table
      [data]="people()"
      [columns]="columns"
      [rowKey]="rowKey"
      tableLabel="People"
      [urlSync]="false"
    >
      <ng-template adaptCellTemplate="name" let-value="value">
        <strong>{{ value }}</strong>
      </ng-template>
    </adapt-data-table>
  `,
})
export class PeopleTable {
  readonly people = signal<Person[]>([
    { id: "ada", name: "Ada Lovelace", age: 36 },
    { id: "grace", name: "Grace Hopper", age: 85 },
  ]);
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", sortable: true },
    { key: "age", sortable: true, align: "end" },
  ];
  readonly rowKey = (person: Person) => person.id;
}
```

Import `PeopleTable` into the consuming standalone component's `imports` and
render `<people-table />`. For NG-ZORRO, change only the kit import above to
`@adapttable/ng-zorro` and complete its host setup.

The frontend tier searches, sorts and pages the array. Omit the
`[urlSync]="false"` binding to keep view state in the URL. Several tables
sharing a URL need distinct
`urlKey` values. Narrow screens use cards; `forceMobile` can select that
layout explicitly.

## Add features deliberately

Import a feature from the same kit as the table, keep its configuration on
the component, and bind it through `[features]`:

```ts
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { multiSort } from "@adapttable/angular-unstyled/multi-sort";

const features = [columnMenu(), multiSort()];
```

`standardFeatures()` from the kit's `/preset` entry is a convenient larger
composition. See [Features](./features.md) for its exact members and the
individual imports.

## Scaffold an Angular table with the CLI

From your Angular application root (the folder containing `angular.json` and
`package.json`), run:

```sh
npx @adapttable/cli init
```

The CLI recognizes an Angular project when **both** `angular.json` and an
`@angular/core` dependency are present. It selects the first installed kit in
this order: Angular Material, ng-bootstrap, Spartan, Taiga UI, NG-ZORRO,
Angular Aria, ngx-bootstrap, then Angular CDK. Install your preferred UI kit
before running the command. It chooses Angular unstyled when no kit signal
is present. Pass `--kit` to choose one yourself, for example
`npx @adapttable/cli init --kit angular-material`.

It writes a standalone `PeopleTable` to `src/app/peopleTable.ts` and prints the
package installation command. Run that printed command, then import
`PeopleTable` into your host component's `imports` and render `<people-table />`.
The CLI does not mount the component or run installation for you. Existing
scaffold files are skipped; use `init --force` only when you intend to overwrite
them. The CLI's version does not need to match the table packages.

The CLI prints the registry command for missing dependencies and the chosen
kit's stylesheet, provider and asset setup instructions. All nine Angular kits
are published on npm; follow the selected kit's setup guide for its native
providers and stylesheets.

## Data and callbacks

The host owns the rows. Replace the array held by `people` after a successful
write; a renderer does not become your database. For remote data, build an
`injectServerData` source over host-owned rows, total, loading and error
signals, or any other source, and pass it through `[source]`.

Callback inputs such as `onViewChange` and `onRowClick` use square brackets.
`[onRowsChange]` receives the rows the table holds each time they change, and
`[prefetch]` a desktop row the pointer enters.
Outputs such as `(columnLayoutChange)` use parentheses. Row selection is
`selection()` from the kit's `/selection` entry, including the ids the host
holds and `onSelectionChange`. Keep callback functions stable on the component.

Continue with [Data tiers](./data-tiers.md), [Columns](./columns.md),
[Accessibility](./accessibility.md), or the
[Angular API reference](../api.md#the-angular-binding).
