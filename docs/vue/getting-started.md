# Get started with Vue tables

The Vue integration provides reactive data sources, a headless
table controller and adapters for Vue Unstyled, Ant Design Vue, Element Plus, Vuetify, Naive UI,
Reka UI, Headless UI, Ark UI, BootstrapVue Next, Vuestic UI, shadcn-vue, Nuxt UI and Quasar. They share AdaptTable's framework-neutral
engine, with Vue-native refs, renderers, effect scopes and component lifecycles.
Each adapter supplies its own controls; the binding owns the table model.

## Availability and scope

The Vue binding, Unstyled adapter and all twelve styled adapters are public
packages. Install the native kit in your Vue application:

```sh
pnpm add @adapttable/vue-unstyled vue@^3.5.0
```

The adapter installs the matching binding and core automatically. Add
`@adapttable/vue` directly if your application imports its composables or types.
No repository checkout or workspace build is needed. Upgrading a table from
before 0.13? Read [Migrate Vue tables to 0.13](./migrating-to-0-13.md). Moving
from core v4 to v5?
[Upgrading from v4](../migrate-from-v4.md) lists the Vue names that moved, and
its codemod rewrites the imports.

Use Node.js `>=22.12.0`. The binding requires Vue `^3.5.0`; adapters can require
a newer Vue patch through their UI-kit peers. Choose a styled kit below for its
installation command, required styles and application providers.

The native table includes sorting, paged or infinite loading and
loading/error states. Optional native features add the search field, phone
cards, the view in the address, a column layout, row selection, multi-sort,
grouped column headings, filters and header filters, cell/row/batch editing, grouping, tree data, row
details and nested tables, resizing, row presentation and actions, density,
fullscreen and Saved Views. The [Vue feature guide](./features.md) lists their
imports, signatures and composition boundaries.

The binding also exposes typed renderer, model and structural Chrome contracts
for adapter authors. Every interactive control belongs to its kit. Use native
factories from `@adapttable/vue-unstyled` feature subpaths with the native table;
binding-only factories require the corresponding adapter slots.

The twelve styled adapters expose the same feature factories, with
kit-specific controls, and every one exports `standardFeatures()` from its
`/preset` entry, an assistant surface from `/assistant` and a controlled
`PivotPanel` from `/pivot`. Every Vue kit exports a `/preset` entry and individual native feature entries (no kit `/features` barrel; that entry belongs to the binding). See the [adapter entry map](./features.md#styled-adapter-feature-entries)
for writer and presentation boundaries. Compose standard Unstyled controls with `standardFeatures()`
from `@adapttable/vue-unstyled/preset`, or choose individual feature entries.

For strict template checking, use Vue tooling with `strictTemplates: true`.
If your template checker restricts custom data attributes, its
`vueCompilerOptions.dataAttributes` can include `"data-*"` for the documented
semantic hooks. Row types, renderer props and selection model events remain
checked in both directions.

### Strict dependency type checking

`strict: true` checks application types. Separately, `skipLibCheck: false`
also checks dependency declaration files. A successful Vite build does not
prove that either type check passed.

The 2026-10-15 packed-package audit found unresolved declaration errors in
these vendor versions with Vue 3.5.44, TypeScript 6.0.3 and vue-tsc 3.3.12:

| Vendor              | Remaining errors with dependency checking enabled                                               |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| Element Plus 2.14.7 | Vue `GlobalComponents` constraints and a recursive `h` declaration.                             |
| Nuxt UI 4.12.0      | Nuxt schema/tooling dependencies, h3 declarations and theme variant constraints.                |
| Vuetify 4.2.6       | Vue `GlobalComponents` constraints and a conflicting DOM `ViewTransition.finished` declaration. |

Each case reproduces with vendor-only imports, without importing AdaptTable.
Every public AdaptTable entry in these three kits passes a separate strict
declaration check. TypeScript 5.9.3 did not resolve the vendor failures either.

A 2026-12-23 check of three more vendors, with Vue 3.5.43 and the same
TypeScript and vue-tsc, also used vendor-only imports:

| Vendor                  | Remaining errors with dependency checking enabled                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| Ant Design Vue 4.2.6    | Vue `GlobalComponents` constraints.                                                                           |
| BootstrapVue Next 1.5.0 | Vue `GlobalComponents` constraints, unresolved `@floating-ui/core` declaration paths and Web Bluetooth names. |
| Vuestic UI 1.10.3       | An undeclared generic (`T_2`) and slot-map constraints in its own declarations.                               |

These results do not establish a fully passing dependency-type gate for a host
application on any of the six kits; projects requiring that gate should wait
for a verified compatible vendor release.

Before diagnosing an upstream error, complete the host configuration:

- Nuxt UI needs generated theme aliases and Vite generation before type
  checking; follow the [Nuxt UI setup](./nuxt-ui.md#application-setup).
- If an explicit `compilerOptions.types` list excludes Bluetooth globals
  needed by VueUse declarations, install `@types/web-bluetooth` and add
  `"web-bluetooth"` to that list.
- Element Plus 2.14.7's VueUse 15 declarations reference Temporal. With
  TypeScript 6, include `"ESNext.Temporal"` alongside the application's other
  `lib` entries. Its root declarations also reference Vue Router types;
  install `vue-router@^4` when importing that entry. Adding a type library
  does not add a runtime polyfill or require enabling router integration.

Those setup corrections remove missing-type errors but do not repair the
vendor declaration conflicts listed above. Keep dependency checking enabled
when validating a fix; do not treat `skipLibCheck: true`, broad ambient module
shims or an index signature added to Vue's global component registry as
evidence that these errors are resolved.

## Production builds

For a Vite app, run `vite build` with its production minifier. Vite 8 uses
Oxc by default. Serve the generated JavaScript and CSS with Brotli where your
host supports it, with gzip for clients that request it. Configure the host
to send the negotiated `Content-Encoding` and `Vary: Accept-Encoding`.
See the [Vite production guide](https://vite.dev/guide/build) and
[HTTP compression guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression).

In the 4.3.0 Vue Unstyled showcase with 100 rows and 10 columns, switching
Vite 8 from esbuild to Oxc changed initial JavaScript transfer from 598 to
585 KiB with gzip. Serving the same Oxc build with Brotli brought it to
520 KiB. Across five cold runs per configuration in Chromium (4× CPU
slowdown, 100 ms latency, 180 KiB/s download), that encoding change moved
the median first usable rows from 6.83 to 6.56 s on desktop and 6.91 to
6.62 s on mobile. These measurements include the showcase.

## Choose a UI kit

Use the table and its feature factories from the same adapter. For example,
`DataTable` from `@adapttable/nuxt-ui` pairs with
`@adapttable/nuxt-ui/command-palette`; a binding-only factory does not supply
Nuxt controls. Switching adapters does not transfer ownership of row data or
create a second query, selection or editing engine.

| Adapter package                  | Application setup                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@adapttable/vue-unstyled`       | Native HTML controls; no UI-kit provider. Style the parts with your own CSS.                                                                                                                  |
| `@adapttable/ant-design-vue`     | Load the adapter's `/styles.css`; Ant Design Vue draws its own styles, so configure its theme and locale through `ConfigProvider`. Collect its CSS-in-JS styles when rendering on the server. |
| `@adapttable/element-plus`       | Element Plus theme CSS and the adapter's `/styles.css`; use Element Plus configuration for locale and SSR providers.                                                                          |
| `@adapttable/vuetify`            | Register Vuetify, provide its application context, and load `vuetify/styles` plus the adapter's `/styles.css`.                                                                                |
| `@adapttable/naive-ui`           | Load the adapter's `/styles.css`; configure Naive UI's theme and locale providers as needed. Collect Naive UI styles when rendering on the server.                                            |
| `@adapttable/reka-ui`            | Load the adapter's `/styles.css`; the adapter uses Reka primitives.                                                                                                                           |
| `@adapttable/vue-headless-ui`    | Load the adapter's `/styles.css`; the adapter uses Headless UI components.                                                                                                                    |
| `@adapttable/vue-ark-ui`         | Load the adapter's `/styles.css`; the adapter uses Ark UI components.                                                                                                                         |
| `@adapttable/bootstrap-vue-next` | Load Bootstrap's CSS, BootstrapVue Next's CSS and the adapter's `/styles.css`; install BootstrapVue Next's `createBootstrap()` plugin.                                                        |
| `@adapttable/vuestic-ui`         | Install Vuestic UI's `createVuestic()` plugin and load `vuestic-ui/dist/vuestic-ui.css` plus the adapter's `/styles.css`; set colors through Vuestic's color presets.                         |
| `@adapttable/shadcn-vue`         | Load the adapter's `/styles.css` and provide shadcn theme tokens. The package includes its licensed, copied controls and compiled CSS.                                                        |
| `@adapttable/nuxt-ui`            | Use Nuxt UI's module in Nuxt, or its official Vite and Vue plugins in a plain Vue app; load theme CSS and provide `UApp`.                                                                     |
| `@adapttable/quasar`             | Register Quasar and load Quasar CSS plus the adapter's `/styles.css`; configure Quasar's locale and RTL support.                                                                              |

Install your chosen adapter and its UI-kit peers, then follow its setup guide:

| Kit               | Install in your Vue application                                                                  | Setup                                        |
| ----------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Ant Design Vue    | `pnpm add @adapttable/ant-design-vue ant-design-vue@^4.2.6 vue@^3.5.0`                           | [Ant Design Vue](./ant-design-vue.md)        |
| Element Plus      | `pnpm add @adapttable/element-plus element-plus@^2.14.7 vue@^3.5.0`                              | [Element Plus](./element-plus.md)            |
| Vuetify           | `pnpm add @adapttable/vuetify vuetify@^4.2.4 vue@^3.5.0`                                         | [Vuetify](./vuetify.md)                      |
| Naive UI          | `pnpm add @adapttable/naive-ui naive-ui@^2.45.3 vue@^3.5.0`                                      | [Naive UI](./naive-ui.md)                    |
| Reka UI           | `pnpm add @adapttable/reka-ui reka-ui@^2.11.0 vue@^3.5.22`                                       | [Reka UI](./reka-ui.md)                      |
| Headless UI       | `pnpm add @adapttable/vue-headless-ui @headlessui/vue@^1.7.23 vue@^3.5.0`                        | [Headless UI](./headless-ui.md)              |
| Ark UI            | `pnpm add @adapttable/vue-ark-ui @ark-ui/vue@^5.40.3 vue@^3.5.0`                                 | [Ark UI](./ark-ui.md)                        |
| BootstrapVue Next | `pnpm add @adapttable/bootstrap-vue-next bootstrap-vue-next@^1.5.0 bootstrap@^5.3.9 vue@^3.5.13` | [BootstrapVue Next](./bootstrap-vue-next.md) |
| Vuestic UI        | `pnpm add @adapttable/vuestic-ui vuestic-ui@^1.10.3 vue@^3.5.0`                                  | [Vuestic UI](./vuestic-ui.md)                |
| shadcn-vue        | `pnpm add @adapttable/shadcn-vue reka-ui@^2.11.0 vue@^3.5.22`                                    | [shadcn-vue](./shadcn-vue.md)                |
| Nuxt UI           | `pnpm add @adapttable/nuxt-ui @nuxt/ui@^4.11.3 tailwindcss@^4 @iconify-json/lucide vue@^3.5.18`  | [Nuxt UI](./nuxt-ui.md)                      |
| Quasar            | `pnpm add @adapttable/quasar quasar@^2.34.0 vue@^3.5.0`                                          | [Quasar](./quasar.md)                        |

Quasar also needs its Vite plugin as a development dependency:
`pnpm add -D @quasar/vite-plugin@^2.0.2`. With npm, write `npm install` in
place of `pnpm add`. Use a Vue version compatible with every UI kit in your
application.

Current pnpm ends an install with `ERR_PNPM_IGNORED_BUILDS` when a dependency
has an install script the application has not decided on. Three kits bring one,
and the decision goes on the same command. Ant Design Vue brings `core-js`,
whose script only prints a message: add `--allow-build='!core-js'`, which
declines it. Vuestic UI and Nuxt UI bring `vue-demi`, whose script selects its
Vue 3 build: add `--allow-build=vue-demi`. npm needs neither.

A component's SSR support does not replace the UI kit's application pipeline.
Ant Design Vue needs its CSS-in-JS styles collected per request. Element Plus
needs request-local ID/z-index providers and its teleport handling; Naive UI needs CSS-render collection. Vuetify and Nuxt UI require host compilation
for their CSS or Vue SFC imports. For production Quasar SSR/SSG, use Quasar CLI
with Vite; its standalone Vite plugin does not support that mode. Keep identical
initial rows, IDs, locale, direction and responsive settings on server and client.

## First table

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { selection } from "@adapttable/vue-unstyled/selection";

interface Person {
  id: string;
  name: string;
  score: number;
}

const rows = shallowRef<readonly Person[]>([
  { id: "ada", name: "Ada", score: 10 },
  { id: "grace", name: "Grace", score: 20 },
]);
const selectedIds = shallowRef<string[]>([]);
function changeSelection(ids: string[]) {
  selectedIds.value = ids;
}
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "score", sortable: true },
];
const rowKey = (person: Person) => person.id;
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    table-label="People"
    :class-names="{ table: 'people-table', th: 'people-heading' }"
    :features="[selection({ selectedIds, onSelectionChange: changeSelection })]"
  />
</template>
```

A leaf column's `key` supplies the default accessor and caption. Add `accessor`
when the value does not come from that property path, and `sortValue` beside it
when the column sorts, groups or totals: those read the row, not the drawn cell.
Supply stable, unique row
IDs through `rowKey`. To publish changes, replace the host's row array, or keep it
in a `ref` and `push` to it, `splice` it or assign one of its rows. An array in a
`shallowRef` has to be replaced. The table never owns or mutates the data.

A row is drawn again when its object changes. To change a row, put a new object
in its place, or hand the table reactive row objects:

```ts
function setScore(id: string, score: number) {
  rows.value = rows.value.map((row) =>
    row.id === id ? { ...row, score } : row
  );
}
```

Writing to a plain row object and handing over a new array that holds the same
object leaves that row as it was drawn. Writing to a reactive row object redraws
its cells; the table sorts, filters and groups by the new value once the row or the
array is replaced.

`selection({ selectedIds, onSelectionChange })` keeps the selected ids in the
host. To reject a request, leave `selectedIds` unchanged. The same request
pattern applies to `columnLayout`/`onColumnLayoutChange` and
`density`/`onDensityChange`. Omit `selectedIds` and pass `defaultSelectedIds`
when the table should keep its own selection. Initial defaults do not reset
later user changes.

The kit supplies native controls and no table theme. Its `classNames` target
semantic table, card and control elements; ordinary class/style/listener
attributes fall through to the root. See the [Vue API](./api.md#native-table)
for the complete prop, slot and class-name contracts.

Every element also carries a `data-adapttable-part` name. A few rules on those
names, in the application's stylesheet, give the table its lines and spacing:

```css
[data-adapttable-part="root"],
[data-adapttable-part="filters-popover"] {
  font-family: system-ui, sans-serif;
  color: #1f2328;
}

[data-adapttable-part="toolbar"],
[data-adapttable-part="footer"],
[data-adapttable-part="pager"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

[data-adapttable-part="toolbar"],
[data-adapttable-part="footer"] {
  margin: 0.75rem 0;
}

[data-adapttable-part="search-field"] {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

[data-adapttable-part="table"] {
  width: 100%;
  border-collapse: collapse;
}

[data-adapttable-part="header-cell"],
[data-adapttable-part="selection-cell"],
[data-adapttable-part="cell"] {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid #e5e7eb;
  text-align: start;
}

[data-adapttable-part="search"],
[data-adapttable-part="rows-per-page"],
[data-adapttable-part="filter-select"],
[data-adapttable-part="filter-operator"],
[data-adapttable-part="filters-button"],
[data-adapttable-part="pager"] button {
  padding: 0.35rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #ffffff;
  color: inherit;
  font: inherit;
}

[data-adapttable-part="sort-button"] {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

[data-adapttable-part="filters-popover"] {
  padding: 0.75rem;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
}
```

## Add filters, editing and view controls

The setup below uses the same `Person` rows as the first table. Use its editable
columns and native feature array in that table, passing `:features="features"`.
The imports and row declarations are included so the setup is self-contained:

```ts
import { shallowRef } from "vue";
import type { ColumnDef } from "@adapttable/vue-unstyled";
import { filters } from "@adapttable/vue-unstyled/filters";
import { headerFilters } from "@adapttable/vue-unstyled/header-filters";
import { editing } from "@adapttable/vue-unstyled/editing";
import { densityChooser } from "@adapttable/vue-unstyled/density";
import { savedViews } from "@adapttable/vue-unstyled/saved-views";

interface Person {
  id: string;
  name: string;
  score: number;
}
const rows = shallowRef<readonly Person[]>([
  { id: "ada", name: "Ada", score: 10 },
  { id: "grace", name: "Grace", score: 20 },
]);
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true, editable: true },
  { key: "score", sortable: true },
];
const features = [
  filters<Person>([{ key: "name", type: "text", label: "Name" }]),
  headerFilters(),
  editing<Person>((row, key, value) => {
    rows.value = rows.value.map((item) =>
      item.id === row.id ? { ...item, [key]: value } : item
    );
  }),
  densityChooser(),
  savedViews({ storageKey: "people-views" }),
];
```

The host applies each edit; for a server write, return its promise and publish
the new rows when it succeeds. `rowEditing` requests one row patch on Save;
`batchEditing` stages multiple row patches until the shared Save action.
See [editing and persistence](./features.md#editing-and-host-persistence) for
validation, conflict handling and undo/redo requirements.

Saved Views capture the state connected to the table's URL backend, including
filters and density. Without `urlState()`, the table and its view features share
a backend in memory. Column layout participates when explicitly wired through
`useColumnLayoutUrlState` and its flush callback; selection, tree/detail
expansion and edit drafts are not captured. See
[what a view restores](./saved-views.md#what-a-view-restores).

## Reactive sources and headless use

Use a source when you want to own fetching or share a table's query state with
other UI. The source is a readonly shallow ref. In script, read `source.value`;
a top-level ref is unwrapped automatically in a Vue template.

```ts
import { shallowRef } from "vue";
import { useDataTable, useFrontendData } from "@adapttable/vue";
import type { ColumnDef } from "@adapttable/vue";

interface Person {
  id: string;
  name: string;
}

// Run inside setup() or an explicitly owned effectScope().
const rows = shallowRef<readonly Person[]>([{ id: "ada", name: "Ada" }]);
const columns: ColumnDef<Person>[] = [{ key: "name", sortable: true }];
const source = useFrontendData({ data: rows, columns, urlSync: false });
const table = useDataTable({
  source,
  columns,
  rowKey: (row: Person) => row.id,
});
const { rows: visibleRows, searchValue, setSearchValue } = table;

setSearchValue("Ada"); // Debounced input; table.setSearch commits immediately.
// visibleRows and searchValue remain reactive after destructuring.
```

Pass this source to the native table as `:source="source"`, or render your own
surface with `useDataTable`. A supplied source wins over `data` and owns query
state; the native table's fallback data source does not claim its URL namespace.

Reactive value inputs accept a plain value, a ref or a getter. Optional inputs
also accept refs/getters whose current value is `undefined`. Callbacks such as
`rowKey`, `getSearchText`, `refetch`, `onQueryChange` and `onViewChange`
remain callbacks. To
replace callback identities reactively, pass a getter for the whole options
object. Never wrap a renderer in a getter just to make it reactive.

For remote rows, choose `useServerData` when the host performs requests and
publishes `rows`/`total`, or `useQuerySource` when an existing query composable
owns fetching and cancellation. See [source contracts](./api.md#data-sources)
for request cancellation and query-library lifecycle rules.

## Cell and header content

The `cell` slot receives `{ row, rowIndex, column, value }`; `header` receives
`{ column, label, sortDir, sortIndex, toggleSort }`. A column's own `cell` or
`headerCell` renderer takes precedence over the corresponding table slot.
A custom header owns its sort control: invoke `toggleSort` if it should sort.
Keep the setup from the first table and replace its template with this one.

```vue
<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :features="[selection({ selectedIds, onSelectionChange: changeSelection })]"
  >
    <template #cell="{ row, column, value }">
      <strong v-if="column.key === 'name'">{{ row.name }}</strong>
      <span v-else>{{ value }}</span>
    </template>
  </DataTable>
</template>
```

For typed value rendering, use `ColumnDef<Person, number>` with a numeric
accessor and renderer. For an SFC renderer, use `componentRenderer(Component,
propsMapper)` so required component props are checked. Heterogeneous table
slots retain the row type but use `unknown` for the column value.

## Responsive layout, URL state and SSR

With [`cards()`](./mobile-cards.md), the table shows cards at 768px and below. Source `paginationMode: "auto"` resolves
to paged on desktop and infinite on mobile. Set `forceMobile` explicitly when
you need a fixed surface. Supply the same responsive options to a separately
created source and table to keep their layout and paging behavior aligned.

A table keeps its view in the address with [`urlState()`](./url-state.md). The
source composables do so by default: use `urlSync: false` for local-only state, or
distinct `urlKey` values for separate tables. URL actions and namespace changes retain request-local state; no
app-global mutable table registry is used.

Call resource-owning composables during component setup or in an active
`effectScope()`. Component subscriptions, browser listeners and source request
commits start after mount, suspend under `KeepAlive` deactivation, and are
released on unmount. A manually created effect scope activates immediately;
its owner must call `stop()`. Custom feature `mount` callbacks run during feature
composition, so guard their external work with the supplied `active` ref.

Server component setup does not activate browser resources. Use the same initial
rows, labels, direction, URL state and `forceMobile` value during SSR and
hydration. The initial responsive surface is desktop unless explicitly forced.
For request-specific URL state, pass a request-local memory adapter seeded from
the incoming URL and let the browser read the same address, as
[URL state on a server](./url-state.md#on-a-server) shows. A query library's own SSR and
`KeepAlive` policies remain that library's responsibility.

A page with more than one Vue application gives each its own
[`app.config.idPrefix`](https://vuejs.org/api/application.html#app-config-idprefix).
Vue numbers ids per application, so two tables would otherwise share the ids their
labels and panels point to.

Continue with the [Vue feature guide](./features.md) for composition examples,
the [Vue API reference](./api.md) for component and adapter contracts, and the
[shared concepts](../concepts.md) for engine ownership.

## Scaffold a Vue/Vite table

Inside an existing plain Vue application, run:

```sh
npx @adapttable/cli init
```

The CLI detects all thirteen Vue kits and defaults to Vue Unstyled when
no styled kit is declared. To choose one explicitly, use
`npx @adapttable/cli init --kit element-plus` (or `vue-unstyled`, `ant-design-vue`, `vuetify`,
`naive-ui`, `reka-ui`, `vue-headless-ui`, `vue-ark-ui`, `bootstrap-vue-next`, `vuestic-ui`,
`shadcn-vue`, `nuxt-ui`, `quasar`). Run the printed
install command, import `PeopleTable.vue` into your host, and call the generated
`installAdaptTable(app)` before mounting. The starter includes native sorting
and filtering. Existing generated files are preserved unless `--force` is given.

Nuxt UI and Quasar also generate `adapttable.vite.ts`: merge its configuration
into your host's Vite configuration using `mergeConfig`, keeping one Vue compiler
plugin. The generated setup owns the appropriate SDK plugins, native CSS and
Nuxt UI Tailwind inputs. Your host's `main.ts`, root component and Vite config
are not overwritten. See the [CLI setup guide](https://github.com/orwa-mahmoud/adapttable/tree/main/packages/shared/cli#vuevite-setup).

The generated templates support plain Vue/Vite browser applications. A Nuxt
framework project is recognized but receives module setup guidance without
writing plain Vite provider files. Follow the Nuxt UI module documentation for
that environment, and Quasar CLI for Quasar SSR/SSG.

## Optional AI binding

Add `@adapttable/ai-vue` when your application needs an agent, conversation
or speech input:

```sh
pnpm add @adapttable/ai-vue
```

It requires Vue `^3.5.0`.
The base table and assistant UI entries remain usable without AI. See
[assistant and approvals](./assistant.md). Assistant integration remains opt-in
after scaffolding the table.

## Explore a connected workspace

The [Vue Unstyled order workspace](/vue/demo/unstyled/workspace/) combines the
native adapter's controls in three small workflows:

- **Order desk:** search and filter twelve fictional orders, edit an owner, open a
  real native line-item table, group by region, select rows or a cell range, and
  export the chosen scope. Save a named filter/sort/grouping/density view for a later
  visit, then rename, apply or delete it using the native management panel. The assistant uses a local script over the real agent
  and approval flow; it does not connect to a model or a provider account.
- **Dispatch plan:** expand delivery runs, select loaded descendants, reorder
  within a run, and inspect a pickup manifest whose consecutive desktop cells
  share a window. Mobile cards repeat each delivery's fields.
- **Revenue review:** inspect grouped totals, an amount-minus-cost formula,
  fictional sparklines and a configurable pivot derived from the same orders.

The workspace supports English and Arabic, responsive cards, a dark appearance,
keyboard controls and a pause/resume flow. All data is fictional and all writes
stay in the browser. Authored orders use this tab’s session storage; named views
use browser storage when available and survive a later visit. Restore sample data resets the order desk;
the dispatch plan is rebuilt from the restored Ready orders. Reloading and retry restore authored changes and selections from this tab’s session storage. Presentation, table queries and pivot choices remain shareable in the URL. See the [feature guide](./features.md) for the supported APIs and composition
boundaries.
