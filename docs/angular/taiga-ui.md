# Taiga UI for Angular

`@adapttable/taiga-ui` renders the Angular binding's table and feature slots
with Taiga UI `^5.26.0`. The kit is available on npm.
Keep the kit and binding releases compatible with their declared dependencies. Taiga UI is Apache-2.0;
the adapter source is MIT.

## Setup

Use Angular 22 and Taiga UI's core, kit, cdk, i18n, styles and icons packages
on one shared version, `^5.26.0`, with their published peers. Copy Taiga's
icons to `assets/taiga-ui/icons` in the build output, or supply your
application's Taiga icon resolver.

Register `provideAdaptTaiga()` from `@adapttable/taiga-ui` in your application's
bootstrap providers. It enables Taiga's event plugins and stable options, and
keeps component styles in the document while Taiga's dropdowns animate closed,
without writing theme attributes to `document.body`, disabling scrollbars
globally, or adding document metadata. Use `AdaptTaigaRoot` for the scoped theme
instead.

Install in an existing Angular 22 application:

```sh
npm install @adapttable/taiga-ui @adapttable/angular @taiga-ui/core@^5.26.0 @taiga-ui/kit@^5.26.0 @taiga-ui/cdk@^5.26.0 @taiga-ui/i18n@^5.26.0 @taiga-ui/styles@^5.26.0 @taiga-ui/icons@^5.26.0 @taiga-ui/event-plugins@^5 @angular/cdk@^22
```

With pnpm, write `pnpm add` in place of `npm install`. The kit also uses
Angular Forms, Router and RxJS, which `ng new` installs. Its theme ships
compiled and scoped to the table, so the build needs no Less and no
document-wide Taiga reset.

Copy Taiga's icons into the build output: add the second entry to
`projects.<name>.architect.build.options.assets` in `angular.json`, after the
`public` folder `ng new` lists there:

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

Merge these providers into the config passed to `bootstrapApplication`:

```ts
import type { ApplicationConfig } from "@angular/core";
import { provideAdaptTaiga } from "@adapttable/taiga-ui";

export const appConfig: ApplicationConfig = {
  providers: [...provideAdaptTaiga()],
};
```

Taiga reads its icons from `assets/taiga-ui/icons` by default; an application
that serves them from another path provides `TUI_ASSETS_PATH` from
`@taiga-ui/core` with that path.

A component test needs the same providers; without them it fails with
`NG0201: No provider found for InjectionToken TUI_OPTIONS`. Register them
before the test creates its component:

```ts
import { TestBed } from "@angular/core/testing";
import { provideAdaptTaiga } from "@adapttable/taiga-ui";

TestBed.configureTestingModule({ providers: [...provideAdaptTaiga()] });
```

The table includes a nested-safe Taiga root. This complete host wraps its table
in `AdaptTaigaRoot` so standalone panels can share the same theme and portal host:

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable, AdaptTaigaRoot } from "@adapttable/taiga-ui";
import { filters } from "@adapttable/taiga-ui/filters";

interface Person {
  id: string;
  name: string;
}

@Component({
  selector: "people-table",
  standalone: true,
  imports: [AdaptDataTable, AdaptTaigaRoot],
  template: `
    <adapt-taiga-root>
      <adapt-data-table
        [data]="people"
        [columns]="columns"
        [rowKey]="rowKey"
        [features]="features"
        [urlSync]="false"
        tableLabel="People"
      />
    </adapt-taiga-root>
  `,
})
export class PeopleTable {
  readonly people: Person[] = [{ id: "1", name: "Ada" }];
  readonly columns: ColumnDef<Person>[] = [
    {
      key: "name",
      sortable: true,
    },
  ];
  readonly rowKey = (person: Person) => person.id;
  readonly features = [filters<Person>([{ key: "name", type: "text" }])];
}
```

The root's `theme` input takes `light` or `dark` and its `dir` input `ltr` or
`rtl`; without them it follows the page.
It accepts projected children or a `content` template for dynamically mounted
applications. Only the Taiga root receives Taiga's scoped theme mixin; no
application-wide reset or global theme variables are installed.

## Controls and feature parity

The adapter supplies Taiga buttons, checkbox inputs, text fields, textarea,
select/list controls, skeletons, dropdowns, modal dialogs, and drawers. Native
hosts retain Angular refs, accessibility attributes, and shared public part
names. The headless binding continues to own state, labels, URL serialization,
announcements, feature models, and host write callbacks.

The feature-entry inventory matches Angular unstyled, including filtering,
header filters, columns, editing and history, bulk actions, grouping, pivot,
row operations, saved views, virtualized rows, mobile cards, keyboard navigation,
context menus, command palette, assistant controls, and approval prompts.

Filter popovers are nonmodal Taiga dropdowns. Drawers have Taiga's real backdrop
and trapped keyboard focus. An Escape dismissal restores the opener. Themed
controls use logical spacing and the same desktop/mobile structure as the
Angular binding. Public `classNames` hooks remain available.

The internal `ɵAdaptTaigaDropdownLabel` export links secondary entries to the
directive that names Taiga's actual freeform popup host. Applications should use
the documented feature factories rather than this internal compatibility helper.

## Release verification

The adapter is published on npm. The source includes behavior, conformance,
SSR and native-control contract fixtures, with integration compilation,
coverage and browser acceptance checks.

See the [package README](https://github.com/orwa-mahmoud/adapttable/tree/main/packages/angular/adapter-taiga-ui)
for the full entry inventory and application setup.

> Register Taiga providers at bootstrap only. Route- or component-level
> providers fail with a cryptic NG0201 error and a blank page.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/angular/demo/taiga-ui/).

<!-- kit-clips: angular/taiga-ui -->
