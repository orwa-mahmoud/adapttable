# @adapttable/cli

A data table in your app with one command. It finds your framework and your UI kit,
writes a starter table drawn with that kit, and prints the exact install line. It also
moves your code from one major version to the next.

```bash
npx @adapttable/cli init
```

```
AdaptTable — detected Mantine.

1. Install the packages:
   pnpm add @adapttable/core @adapttable/mantine

2. Scaffolded: src/PeopleTable.tsx

3. Import { PeopleTable } from "./PeopleTable" and render <PeopleTable /> in your app.
   Import "@mantine/core/styles.css" once and wrap your app in <MantineProvider>.
   Docs: https://adapttable.orwamahmoud.com/react/mantine/
```

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/)** · **[Getting started](https://adapttable.orwamahmoud.com/react/getting-started/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

## Features

- **Detects your UI kit** from `package.json` — Mantine, MUI, Chakra, Ant Design, Radix,
  Base UI, shadcn/ui (via `components.json`) or Tailwind for React; the
  nine Angular kits; the thirteen Vue kits.
- **Prints the exact install command** for the matching adapter plus the peer
  packages it needs; run it yourself with your package manager.
- **Scaffolds a working table** wired to your kit, not a blank file: sortable, with
  filtering, selection, editing, grouping and every other feature one import away.
- **Moves your code to the next major** — `migrate-v3`, `migrate-v4`, `migrate-v5` and
  `migrate-v6` rewrite what each major changed, in React, Vue and Angular code, and list
  what needs your decision with its file and line.
- **Programmatic API** — call it from your own scripts, not only the terminal.

## What it does

- **Detects Angular** only when `package.json` lists `@angular/core` in
  dependencies or devDependencies **and** `angular.json` is present.
  Otherwise a declared `vue` dependency selects the Vue scaffold; other
  projects retain React. Nuxt applications are recognized and receive a module
  setup link without writing plain Vite provider files.
- **Detects your UI kit** from `package.json` — Mantine, MUI, Chakra, Ant
  Design, Radix Themes, Base UI, shadcn/ui (via `components.json`), or
  Tailwind for React; all nine shipped Angular kits; Vue Unstyled, Element Plus,
  Ant Design Vue, Vuetify, Naive UI, Reka UI, Headless UI, Ark UI, BootstrapVue Next, Vuestic UI,
  shadcn-vue, Nuxt UI and Quasar for plain Vue/Vite.
  Kit detection stays within the detected framework, including in mixed projects.
- **Detects your package manager** (pnpm / yarn / bun / npm) from the
  `packageManager` field or the lockfile, in the project or in the workspace
  root above it, and **prints** the right install command — it never installs
  anything itself; you run the command it shows. The command names the
  adapter and whatever the project lacks of the kit's own packages, the UI
  library included, at the ranges the adapter accepts; what `package.json`
  already lists is left as it is. Mantine 9 needs React 19.2, so a project on
  an older React gets Mantine 8.
- **Scaffolds** `src/PeopleTable.tsx` for React, `src/app/peopleTable.ts`
  for Angular, or `src/PeopleTable.vue` with `src/adapttable.ts` for Vue, a
  sortable starter table wired to
  the matching adapter (every optional behavior is one feature import away — see
  the docs). Pass `--force` to overwrite an existing file.
  Use `--kit <kit>` to choose a kit explicitly within the detected framework.
- **Says how it chose the kit.** `detected Mantine` when the project lists the
  kit, `using Mantine (--kit mantine)` when you named it, and
  `no UI kit found in package.json; using native HTML controls` when it fell
  back to `@adapttable/unstyled`. A UI library older than the adapter accepts
  gets a note naming the major it needs.
- **Answers `--help`** after any command without running it, and `--version`.
- **One step it can't do for you:** the kit's own provider and stylesheet.
  The last step it prints names yours: `MantineProvider` and Mantine's
  stylesheet, Chakra's `ChakraProvider`, Radix's `Theme` and stylesheet, the
  Tailwind `@source` line for shadcn/ui; Material UI, Ant Design, Base UI and
  the unstyled kit render without one. Angular setup is below.

## Migrate from v5

```bash
npx @adapttable/cli migrate-v6 src
npx @adapttable/cli migrate-v6 src --check
```

The command takes an app to core 6 and the React kits 6, Vue 0.13 or Angular 0.17:

- It adds the features a table uses and does not name: `urlState()`, `search()`,
  `cards()` and `columnLayout()` in every framework, `selection()` in React, and
  `multiSort()`, `fitColumns()` and `collapsibleColumnGroups()` in Vue.
- It moves `urlKey` and `urlAdapter` into `urlState()`.
- It rewrites `sortBy`, `sortDir` and `setSort` to `sortLevels` and `setSortLevels`.
- It edits an Angular template file together with its component.

What it leaves for you is listed with its file, line and reason. `--check` reports
without writing. The guides list every change:
[React](https://adapttable.orwamahmoud.com/react/migrate-from-v5/),
[Vue](https://adapttable.orwamahmoud.com/vue/migrating-to-0-13/) and
[Angular](https://adapttable.orwamahmoud.com/angular/migrating-to-0-17/).

## Migrate from v4

```bash
npx @adapttable/cli migrate-v5 src
npx @adapttable/cli migrate-v5 src --check
```

The command moves each value v5 took off `@adapttable/core` to the entry that
serves it now, and imports each renamed value or type under its v5 name while
keeping the name your file uses. It reads `.vue` components as well as script
files, and a second run changes nothing. The
[v4 migration guide](https://adapttable.orwamahmoud.com/react/migrate-from-v4/)
lists every move and rename.

## Migrate from v3

```bash
npx @adapttable/cli migrate-v4 src
npx @adapttable/cli migrate-v4 src --check
```

The command moves each import v4 moved to the entry that serves it now,
keeps a renamed export under the name your file uses, and redirects moved
subpaths. Changes of meaning or shape are reported with their source
locations and left untouched. The
[v3 migration guide](https://adapttable.orwamahmoud.com/react/migrate-from-v3/)
lists every one.

## Migrate from v2

```bash
npx @adapttable/cli migrate-v3 src
npx @adapttable/cli migrate-v3 src --check
```

The command moves the 72 adapter-contract imports to
`@adapttable/react/adapter`. Changes that need a behavior choice are reported
with their source locations and left untouched. A second run is a no-op.

## Vue/Vite setup

Inside a plain Vue 3.5 application:

```sh
npx @adapttable/cli init
npx @adapttable/cli init --kit element-plus
```

Explicit Vue kit identifiers: `vue-unstyled`, `element-plus`, `ant-design-vue`, `vuetify`,
`naive-ui`, `reka-ui`, `vue-headless-ui`, `vue-ark-ui`, `bootstrap-vue-next`, `vuestic-ui`,
`shadcn-vue`, `nuxt-ui`, `quasar`. Dependency detection stays within Vue. A `components.json` selects shadcn-vue before its underlying
Reka dependency; a concrete styled-kit dependency still takes priority.

Run the printed install command, then render the generated component:

```vue
<script setup lang="ts">
import PeopleTable from "./PeopleTable.vue";
</script>

<template><PeopleTable /></template>
```

Register the generated host setup once before mounting:

```ts
import { createApp } from "vue";
import App from "./App.vue";
import { installAdaptTable } from "./adapttable";

const app = createApp(App);
installAdaptTable(app);
app.mount("#app");
```

The starter has Name/Role sorting and a native Name filter. Each styled kit
loads its required CSS; Vuetify and Quasar register their plugins, and Nuxt UI
registers its Vue plugin and wraps the table in `UApp`. Vue Unstyled needs no
stylesheet. Naive UI and Element Plus can inherit your existing theme/locale
providers. Ant Design Vue keeps its theme in `ConfigProvider` and reads it through
its design tokens; pass `locale`, `dir` and `density` to the table directly. shadcn-vue ships its compiled controls and CSS; no Tailwind build is
required for that kit.

For Nuxt UI and Quasar, init also writes `adapttable.vite.ts`. Merge its native
configuration into your host Vite configuration; it includes the Vue compiler,
so keep only one registration of that compiler:

```ts
import { defineConfig, mergeConfig } from "vite";
import { adaptTableViteConfig } from "./adapttable.vite.ts";

export default defineConfig(
  mergeConfig({/* your other settings */}, adaptTableViteConfig)
);
```

Nuxt UI's generated CSS is processed with its official Tailwind/Vite plugin;
its command includes Tailwind CSS and the default Lucide icon collection. Enable router integration in the generated plugin
if your host uses Vue Router. The CLI preserves every existing generated file
unless you pass `--force`; it never rewrites `main.ts`, `App.vue` or Vite config.

These templates target plain Vue/Vite browser apps. Nuxt framework applications
use their kit's module/plugin conventions instead; init explains that setup
and writes nothing there. Quasar SSR/SSG uses Quasar CLI rather than this plain
Vite starter. See [Vue installation and providers](https://adapttable.orwamahmoud.com/vue/getting-started/).

The generated applications are verified through native production builds and
rendered interactions. An additional check of every SDK declaration with
`skipLibCheck: false` currently reports upstream declaration errors for the
Vuetify framework and Nuxt UI Vue plugin. That stronger vendor check is not
claimed as passing; init does not add type suppressions or change your tsconfig.

## Angular setup

With both Angular markers present, `init` writes a standalone `PeopleTable`
component. Installed SDK dependencies select one of the nine supported Angular
kits; without a matching SDK, it uses `@adapttable/angular-unstyled`. Use
`--kit` to choose explicitly, for example
`npx @adapttable/cli init --kit angular-material`. React kit dependencies,
Tailwind and `components.json` do not override that Angular selection.

All nine Angular kits are public npm packages. Run the printed install command
with your package manager. The CLI does not check registry availability,
install packages or edit `package.json`.

In an app component beside the generated file, import and render it:

```ts
import { Component } from "@angular/core";
import { PeopleTable } from "./peopleTable";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [PeopleTable],
  template: "<people-table />",
})
export class App {}
```

The component uses `ColumnDef` from `@adapttable/angular` and `AdaptDataTable`
from the chosen kit, with Ada Lovelace, Alan Turing and Grace Hopper as starter
rows. Name and Role are sortable. The CLI leaves your app component,
`angular.json` and styles unchanged, and preserves an existing generated
component unless you pass `--force`.

The NG-ZORRO kit targets Angular 22 and NG-ZORRO 22.1.1. Its host peers are
`@angular/cdk`, `@angular/common`, `@angular/core`, `@angular/forms`,
`@angular/platform-browser`, `@angular/router` and `ng-zorro-antd`.
The printed command includes `ng-zorro-antd` and the CDK, forms and router
peers a project lacks, with Angular 22 ranges, and leaves already declared
peers out; match any missing Angular
peers to your installed Angular version. Register `provideNzI18n(en_US)` from `ng-zorro-antd/i18n` in your bootstrap
providers so NG-ZORRO's own texts are English, and load its stylesheet once
from your app's global CSS:

```css
@import "ng-zorro-antd/ng-zorro-antd.min.css";
```

The native kit requires no theme stylesheet.
For another kit, follow its provider and stylesheet instructions in the
[Angular setup guide](https://adapttable.orwamahmoud.com/angular/getting-started/).

## Programmatic use

The building blocks are exported and pure (easy to test/automate):

```ts
import { detectFramework, detectKit, runInit } from "@adapttable/cli";

detectKit({ "@mui/material": "^6" }).kit; // "mui"

const dependencies = { "@angular/core": "^22.2.0", "ng-zorro-antd": "^22.1.1" };
const framework = detectFramework(dependencies, { hasAngularJson: true });
detectKit(dependencies, { framework }).kit; // "ng-zorro"
```

`runInit` reports the detected `framework` alongside its kit, generated paths
and install command. `detectKit` defaults to React when its framework option
is omitted, and existing `KitInfo` values need no new required property.

## Documentation

Getting started with [React](https://adapttable.orwamahmoud.com/react/getting-started/), [Angular](https://adapttable.orwamahmoud.com/angular/getting-started/) or [Vue](https://adapttable.orwamahmoud.com/vue/getting-started/) · [Versioning](https://adapttable.orwamahmoud.com/versioning/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
