# AdaptTable versioning & stability policy

AdaptTable follows [Semantic Versioning](https://semver.org/). This page states
what that means in practice, what the committed-stable API surface is, and how
deprecations are handled — so you can upgrade with confidence.

## Versioning policy

Given `MAJOR.MINOR.PATCH`:

- **PATCH** — bug fixes and internal improvements that don't change the
  public API. Always safe to adopt.
- **MINOR** — new features and backwards-compatible changes. Code written
  against the current minor keeps working on the next.
- **MAJOR** — breaking changes to the public API. We avoid these; when one is
  unavoidable, it ships in a major with a migration note in the CHANGELOG.

The published packages (`@adapttable/core`, the `@adapttable/react`,
`@adapttable/vue` and `@adapttable/angular` bindings, their kits,
`@adapttable/i18n`, `@adapttable/server`, `@adapttable/ai`, the
`@adapttable/ai-react`, `@adapttable/ai-vue` and `@adapttable/ai-angular`
bindings, and `@adapttable/cli`) each follow
[changesets](https://github.com/changesets/changesets) **independently**: a
package only bumps when a changeset names it. Internal dependencies are exact
pins at publish time: each kit pins its framework binding,
`@adapttable/shadcn` also pins `@adapttable/unstyled`, each binding pins
`@adapttable/core` and `@adapttable/i18n`, each AI binding pins
`@adapttable/ai` and its framework binding, and `@adapttable/i18n`,
`@adapttable/server` and `@adapttable/ai` pin `@adapttable/core`, so you do
not need matching version numbers across kits — install the adapter you use
and let npm pull the binding and core it was published against. `@adapttable/cli` versions on its own cadence; its programmatic API
is still part of the public surface below.

## Stability

Each package carries its own version, and what its stability depends on is
its major line. The exact current version is on npm and at the top of the
package's `CHANGELOG.md`.

| Package                                                                                                                                                              | Major line |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `@adapttable/core`, the React kits                                                                                                                                   | `5.x`      |
| `@adapttable/i18n`                                                                                                                                                   | `4.x`      |
| `@adapttable/react`, `@adapttable/cli`                                                                                                                               | `3.x`      |
| `@adapttable/vue`, `@adapttable/angular`, their kits, `@adapttable/server`, `@adapttable/ai`, `@adapttable/ai-react`, `@adapttable/ai-vue`, `@adapttable/ai-angular` | `0.x`      |

The packages at `1.0` and above are **stable**. The full SemVer contract above
applies to them: breaking changes to the public API surface (below) ship only
in a major release, with a migration note in the relevant package's
`CHANGELOG.md`. The packages at `0.x` follow SemVer's rule for that line: a
minor may carry a breaking change, and its changelog names it. In
practice such changes are rare — most releases are additive minors and safe
patches.

### Stability tiers

Every entry point belongs to one tier, and the tier says what a minor release
may change.

| Tier            | Entries                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | A minor release                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Application API | `@adapttable/core` and its `/engine`, `/grouping`, `/locale`, `/editing`, `/selection`, `/query`, `/pivot`, `/formula`, `/incremental-flat`, `/stream`, `/pdf`, `/xlsx` and `/export` entries; each binding's main entry and its `/features`, `/pdf`, `/xlsx`, `/pivot`, `/formula`, `/stream` and `/sparkline` entries; `@adapttable/vue/nested-table`; `@adapttable/angular/window`, `/virtualize` and `/router`; the kits' main entries and feature subpaths; `@adapttable/ai`, `@adapttable/server`, `@adapttable/i18n`, `@adapttable/cli` and the three AI bindings | adds names and optional options only                                                                      |
| Kit contract    | `@adapttable/react/adapter` and `/window`, `@adapttable/vue/adapter` and the entries under it, `@adapttable/angular/adapter` and `/toolbar`                                                                                                                                                                                                                                                                                                                                                                                                                              | adds names, optional members and optional slots only; a kit built for one minor keeps working on the next |
| Internal        | `@adapttable/core/binding`, `@adapttable/core/window`, `@adapttable/core/conformance`, `@adapttable/ai/runtime`                                                                                                                                                                                                                                                                                                                                                                                                                                                          | may change; the bindings, kits and AI packages that build on them are released together                   |

An application that imports only from the first tier upgrades across minors
without code changes. A new option, slot or member arrives optional with a
documented default; output unions (notice kinds, row kinds, densities) may
gain members, so code that switches on them keeps a default branch. A contract
the host implements (a custom `TableSource` and its capabilities, the CLI's
`InitIO`) gains only optional members, so an implementation keeps compiling.

## Supported UI-kit versions

Each adapter declares a wide peer range for its kit, and a weekly, non-blocking
peer-matrix workflow typechecks each adapter against the **oldest and newest**
supported major — so a claimed-but-broken version is caught before you hit it:

| Adapter                                       | Kit peer range                                                     |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `@adapttable/mantine`                         | `@mantine/core` + `@mantine/hooks` 7.2+ – 9                        |
| `@adapttable/mui`                             | `@mui/material` 6.1.2+ – 9 + `@emotion/react`/`@emotion/styled` 11 |
| `@adapttable/chakra`                          | `@chakra-ui/react` 3.13+ and `@emotion/react` 11                   |
| `@adapttable/antd`                            | `antd` 6                                                           |
| `@adapttable/radix`                           | `@radix-ui/themes` 3                                               |
| `@adapttable/base-ui`                         | `@base-ui/react` ^1.6                                              |
| `@adapttable/unstyled` / `@adapttable/shadcn` | no UI-kit dependency                                               |

`react` / `react-dom` 18 and 19 are supported across every package.

## Public API surface

**What is exported and documented is supported.** Removal or narrowing of
that surface happens in a major, with a migration note. A symbol tagged
`@internal` is not the contract even when it appears in the published
`.d.ts`. The complete name list lives on the [API reference](./api.md);
this page names every **supported entrypoint** so a derived allowlist
cannot omit one.

### `@adapttable/core`

The framework-neutral engine: `createBasicTableEngine` and the view it publishes;
`TableSource`; the neutral column and filter models (`ColumnInput`,
`ColumnFilter`, `ColumnLayoutState`, …); the data operations — filtering,
sorting, paging; the URL-state contracts (`UrlStateAdapter`,
`routerUrlAdapter`); the labels contract. No React in its import graph. The
[API reference](./api.md) lists every export on this entry.

### `@adapttable/react`

The React binding: the `useFrontendData` / `useQuerySource` / `useServerData`
source builders; `useDataTable` and its prop-getters; `BaseDataTableProps`;
`ColumnDef` and the other React column types, whose render callbacks return
elements; the URL-state hooks (`useColumnLayoutUrlState`,
`useDensityUrlState`, …); column-layout, selection, sorting, pagination and
virtualization hooks.

### `@adapttable/react/features`

Canonical home of the feature factories (`rowReorder`, `savedViews`,
`grouping`, `editing`, `virtualize`, `columnMenu`, `cellNavigation`,
`applyTableFeatures`, …). Kit subpaths re-export this entry; values stay
off the core main barrel.

### `@adapttable/react/adapter`

The supported **adapter-author** boundary. A ninth adapter is built from this
entry — `useTableFeatures`, `useDataTableShell`, chrome components, slot contracts, pager and pin
math, announcers — with the same SemVer promise as the main entry. App code
rarely imports it; reaching for it is choosing that contract, not an
undocumented escape. There is no private channel behind it.

### Focused core subpaths

Each is a published, supported entry — not an implementation detail:

| Entry                               | What it is                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@adapttable/core/binding`          | The framework-neutral adapter machinery `@adapttable/react/adapter` re-exports — import it from there                                                        |
| `@adapttable/core/editing`          | Cell and row editing (`createCellEditSession`, `createEditHistory`, …)                                                                                       |
| `@adapttable/core/engine`           | Table constructors (`createTableEngine`, `createBasicTableEngine`, …)                                                                                        |
| `@adapttable/core/export`           | CSV and the export route (`rowsToCsv`, `downloadCsv`, `downloadTableCsv`) and the export writer contract                                                     |
| `@adapttable/core/formula`          | Formula columns (`buildFormulaColumns`, `FormulaValue`, …)                                                                                                   |
| `@adapttable/core/grouping`         | Row grouping (`buildGroupedFlatModel`, `groupSelectionState`, …)                                                                                             |
| `@adapttable/core/incremental-flat` | A filtered and sorted snapshot with no grouping (`createFlatIncrementalView`, `configureFlatIncrementalView`, `applyFlatRowPatches`, `applyFlatRowPatchLog`) |
| `@adapttable/core/locale`           | The shared locale-tag resolver (`resolveLocaleTag`, `normalizeLocaleTag`)                                                                                    |
| `@adapttable/core/pdf`              | Print / PDF writers and page layout (`PrintPageSize`, `PrintPageBreak`, …)                                                                                   |
| `@adapttable/core/pivot`            | Pivot engine (`pivot`, `serverPivotResult`, field helpers, pivot URL codecs)                                                                                 |
| `@adapttable/core/query`            | The query model without React — codecs a backend can load                                                                                                    |
| `@adapttable/core/selection`        | Selection (`SelectionContribution`, `createAllMatchingScope`, …)                                                                                             |
| `@adapttable/core/stream`           | Live row patches (`RowPatch`, `RowPatchEvent`, …)                                                                                                            |
| `@adapttable/core/xlsx`             | Spreadsheet export writer                                                                                                                                    |

A name a focused entry owns is served by that entry only: the editing, pivot,
formula, grouping, stream and selection names are not on the main entry. The
query codecs and `createBasicTableEngine` are on the main entry as well, since
every table speaks them.

`@adapttable/react` publishes the React-facing counterparts of the ones that
need elements — `/formula`, `/pivot`, `/stream` — plus `/sparkline`, the
sparkline column helper. `pivotTableModel` lives on `@adapttable/react/pivot`.

### Adapter main entries

Published React kits: `@adapttable/mantine`, `@adapttable/mui`,
`@adapttable/chakra`, `@adapttable/antd`, `@adapttable/radix`,
`@adapttable/base-ui`, `@adapttable/unstyled`, `@adapttable/shadcn`. The Vue
and Angular kits are listed in their own
[Vue](./vue/getting-started.md) and [Angular](./angular/getting-started.md)
guides.

Each main entry exports `<DataTable>` with `DataTableProps` /
`DataTablePropsBase` / `DataTableSlots` / `SavedViewsMenuProps`, plus the
documented kit extras (Mantine chrome components, unstyled/shadcn building
blocks, Radix and Base UI accent unions, unstyled `IconProps`, shadcn's
`shadcnClassNames`). `@adapttable/base-ui` also publishes `./styles.css`, its
minimal chrome stylesheet. Styled kits do **not** expose every internal node —
their `classNames` are the documented wrapper hooks; per-node classes and
`data-adapttable-part` are the unstyled/shadcn contract.

### Kit feature subpaths

The same paths on every published React adapter, each drawing its feature
with that kit's controls (and the pivot panel on `/pivot`):

`/preset`, `/assistant`, `/batch-editing`, `/bulk-actions`,
`/cell-navigation`, `/cell-span`, `/column-groups`, `/column-layout`,
`/column-menu`, `/column-selection`, `/command-palette`, `/context-menu`,
`/density`, `/editing`, `/export`, `/extra-rows`, `/filtering`, `/filters`,
`/find-in-table`, `/fit-columns`, `/fullscreen`, `/grouping`,
`/grouping-panel`, `/header-filters`, `/multi-sort`, `/nested-table`,
`/pinned-summary-rows`, `/pivot`, `/print`, `/resizable-columns`,
`/row-actions`, `/row-appearance`, `/row-detail`, `/row-pinning`,
`/row-reorder`, `/saved-views`, `/selection`, `/selection-stats`,
`/side-panel`, `/status-bar`, `/tree`, `/virtualize`.

`/preset` carries `standardFeatures` — the composed starting point. Import
from the kit you mount (`@adapttable/mantine/row-reorder`, …) so the factory
and the table share one package.

### `@adapttable/i18n`

`loadLabels`, `hasLocale`, `LocaleKey` and the direction helpers
(`getDirection`, `isRtlLocale`, `primarySubtag`, `RTL_LANGUAGES`). `/catalog`
has `getLabels` and `locales`; `/locales/<tag>` has one locale.
`/table-labels` has `loadTableLabels`, a language without the assistant's
strings, and `/assistant-labels` has `loadAssistantLabels`, those strings alone.

### `@adapttable/ai`

`createAgentSession`, the `adapttable.agent.v1` manifest and the
`CAPABILITY_KEYS` catalog. Optional — core and adapter roots do not
re-export it. Its subpaths are supported entries too:

| Entry                      | What it is                                                                 |
| -------------------------- | -------------------------------------------------------------------------- |
| `@adapttable/ai/agent`     | The table agent controller (`createTableAgentController`)                  |
| `@adapttable/ai/json`      | Provider-neutral JSON tool envelope (`executeEnvelope`, `executeJsonTool`) |
| `@adapttable/ai/openai`    | OpenAI tool definitions and execution (`executeOpenAITool`)                |
| `@adapttable/ai/mcp`       | MCP tool execution (`executeMcpTool`, `mcpListChanged`)                    |
| `@adapttable/ai/http`      | The agent HTTP wire (`AGENT_HTTP_LIMITS`, `AgentHttpError`)                |
| `@adapttable/ai/assistant` | The assistant loop (`createTableAssistant`, `planUndo`)                    |
| `@adapttable/ai/context`   | Context and prompt builders (`buildAgentContext`, `agentInstructions`)     |
| `@adapttable/ai/voice`     | Dictation (`createSpeechInput`)                                            |
| `@adapttable/ai/webmcp`    | WebMCP registration (`registerWebMcpTools`)                                |
| `@adapttable/ai/ag-ui`     | AG-UI protocol tools (`aguiTools`)                                         |
| `@adapttable/ai/ai-sdk`    | AI SDK stream adapter (`aiSdkCapability`)                                  |
| `@adapttable/ai/mcp-apps`  | MCP Apps host bridge (`createMcpAppBridge`)                                |

### `@adapttable/ai-react`

`tableAgent`, `useTableAssistant`, `useSpeechInput` and `TABLE_AGENT_STATE`. Depends on `@adapttable/ai` and
`@adapttable/react`. The AI root stays React-free.

### `@adapttable/server`

`parseTableQuery` against a `QuerySchema`, returning `ServerTableQuery` and
`QueryRejection[]`. `QueryInput` is a `Request`, `URL`, query string or
`URLSearchParams`.

### `@adapttable/cli`

The `adapttable` binary — `init [--force] [--kit <kit>]`, `migrate-v3`,
`migrate-v4`, `migrate-v5` and `migrate-column-layout`, each migration as
`[paths...] [--check]` — and the programmatic surface:
`detectFramework` / `Framework`, `detectKit`, `runInit`, `choosePackageManager`, `installCommand`,
`scaffoldFiles`, plus `KITS` / `Kit` / `KitInfo` / `SHADCN`,
`packagesFor` / `mergeDependencies`, `starterComponent` / `ScaffoldFile` /
`STARTER_PATH`, `PackageManager`, `InitError`, `InitOptions` /
`InitResult` / `InitIO`. `./package.json` and the binary path are not typed
entrypoints.

## Customization ladder

Four rungs, each more surface than the last. A styled adapter does not
pretend to be the last two:

1. **Kit theming and adapter defaults** — the table looks like the rest of
   the app because it is built from that kit. Theme through the kit
   provider; no AdaptTable class map required.
2. **Structural slots, `classNames`, and render callbacks** — replace a
   region (`slots.empty`, `toolbar`, `confirm`) or restyle the hooks the
   kit documents. Styled adapters expose wrapper hooks (`root`, `toolbar`,
   `table`, `card`, `footer`), not every cell and icon.
3. **Unstyled / shadcn per-node classes** — `@adapttable/unstyled` (and
   `@adapttable/shadcn` on top of it) expose a `classNames` key and a
   stable `data-adapttable-part` on every rendered node. That part map is
   the contract; see [customization](./customization.md).
4. **Headless markup** — `useDataTable` and the prop-getters, or a custom
   adapter over `@adapttable/react/adapter`. You own every pixel.

Reach for the lowest rung that does the job. Jumping to `/adapter` or
headless getters to restyle a button is using the wrong contract.

## Deprecation policy

When an API is retired, it is **not** removed immediately:

1. The deprecated API is marked `@deprecated` with a JSDoc note pointing to the
   replacement.
2. It keeps working until the next **major** release.
3. Only a major release removes it, and only once an earlier release has
   marked it deprecated.

We never silently remove a documented public API.

v3 is the one release that did not follow step 3 for its enabling props: the
last v2 release (`@adapttable/core@2.9.0`) carried no `@deprecated` note on the
`<DataTable>` props v3 replaced with features, and v3 removed them in the
major. Its main-entry adapter aliases were deprecated in v2 as step 1
describes. [Upgrading from v2](./migrate-from-v2.md) maps every removed prop
to its feature, and `npx @adapttable/cli migrate-v3` reports each one in a
codebase.

## Releasing

Releases are produced by changesets: open a changeset describing which packages
changed, merge it, and the release workflow versions **only those packages** and
publishes them to npm with a generated per-package `CHANGELOG.md`. See
[CONTRIBUTING.md](../CONTRIBUTING.md) for the contributor flow.
