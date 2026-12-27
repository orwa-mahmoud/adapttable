# AdaptTable FAQ — free MUI X / ag-Grid alternative, RTL, SSR

Short, direct answers to the things people ask when choosing a React table.
(Looking for a quick comparison table instead? See
[comparison.md](./comparison.md). Looking for what the product does not
do? See [limitations.md](./limitations.md).)

**Jump to a feature:** [URL state](./url-state.md) ·
[Filtering](./filtering.md) · [Virtualization](./virtualization.md) ·
[i18n & RTL](./i18n-rtl.md) · [Accessibility](./accessibility.md) · [Realtime](./realtime.md) ·
[Column management](./column-management.md) ·
[Data tiers](./data-tiers.md) ·
[Live demo](https://adapttable.orwamahmoud.com/react/demo/)

**Migrating from another table:**
[MUI X DataGrid](./migrate-from-mui-x-datagrid.md) ·
[TanStack Table](./migrate-from-tanstack-table.md) ·
[mantine-datatable](./migrate-from-mantine-datatable.md) ·
[ag-Grid](./migrate-from-ag-grid.md) ·
[mui-datatables](./migrate-from-mui-datatables.md) ·
[material-table](./migrate-from-material-table.md)

## What is AdaptTable?

AdaptTable is a **headless, UI-agnostic React data table**. A single headless
engine (`@adapttable/core`) powers ready, batteries-included adapters for
**Mantine, MUI, Chakra, Ant Design, Radix, Base UI, shadcn/ui, and unstyled Tailwind**. You get
TanStack-Table-style headless freedom _and_ a styled table for the UI kit you
already use — from the same core.

## What is the best headless React table that works with my design system?

If you use **Mantine, MUI, Chakra, Ant Design, Radix, Base UI, or shadcn/ui**, AdaptTable
gives you a fully-featured table (sorting, filtering, selection, pagination,
infinite scroll, optional virtualization, URL state, i18n/RTL, dark mode) that
matches your kit without building the UI yourself. If you're on a different
kit or plain Tailwind, the unstyled adapter exposes semantic HTML with `data-*`
and `className` hooks, and the headless `useDataTable` core works with any
markup.

## Which UI libraries does AdaptTable support?

Eight React adapters from one API: **Mantine, MUI, Chakra UI, Ant Design, Radix
Themes, Base UI, shadcn/ui, and unstyled** (for Tailwind or your own CSS) —
each kit adapter rendered with that kit's real components, plus a headless
core (`useDataTable`) that works with any markup. Install only the adapter
you use.

## Is there a free alternative to MUI X DataGrid or ag-Grid?

Yes — AdaptTable is **MIT-licensed and fully free**, including server-side
data, infinite scroll, filtering and selection. MUI X DataGrid and ag-Grid are
**open-core**: their advanced server-side data and infinite-loading
capabilities sit behind paid Pro/Premium or Enterprise tiers.

Six more sit in those same paid tiers and are MIT here:
[pivoting](./pivot.md), [tree data](./tree-data.md),
[cell-range selection, range clipboard copy/paste and the fill
handle](./cell-navigation.md), and
[Excel (.xlsx) export](./customization.md#export). What the paid tiers still
have is integration — one spreadsheet surface with its tool panels assembled —
where AdaptTable gives you the parts. [Comparison](./comparison.md) has the
table, with each vendor's tier named.

The MUI adapter gives a DataGrid-style experience at no cost.

## Is AdaptTable free?

Yes — every package is **MIT-licensed and completely free**, including
server-side data, infinite scroll, filtering, selection, and virtualization.
There is no paid tier and no feature gated behind a license (unlike the
open-core AG Grid Enterprise or MUI X DataGrid Pro / Premium).

## How does it handle responsive tables on mobile?

It does not try to squeeze desktop columns into a tiny viewport. With `cards()`,
rows turn into cards on a phone, with labels per value; `hideOnMobile`
drops the low-value columns so the ones that matter lead each card.
This avoids the horizontal-scroll table pattern that breaks many responsive
apps.

## How do I use the same table for client-side and server-side data?

Use one `TableSource` contract for both:

```tsx
// in-memory
const source = useFrontendData({ data: rows, columns });
// server-paginated (wraps your useInfiniteQuery hook) — the table is identical
const source = useQuerySource({ usePaginatedQuery });
```

`<DataTable source={source} … />` doesn't change between them.

## Does AdaptTable support RTL and Arabic?

Yes, RTL is first-class. Column alignment uses **logical CSS** (`start`/`end`),
so it flips automatically under `dir="rtl"`. The optional `@adapttable/i18n`
package ships **20 locales** — English, Arabic, Czech, German, Spanish, Persian,
French, Hebrew, Hindi, Indonesian, Italian, Japanese, Korean, Polish, Portuguese, Russian,
Turkish, Urdu, Simplified Chinese, and Traditional Chinese — plus `getDirection` /
`isRtlLocale` helpers. Arabic, Hebrew, Persian, and Urdu are right-to-left.

## Does it have dark mode?

Dark mode is **seamless** — it's inherited from your UI kit's theme, with
logical color choices and no hardcoded surfaces that fight the host theme.

## Can I animate rows? Do I need GSAP?

Animation is **opt-in and dependency-free** — the built-in entrance stagger
uses the Web Animations API and honours `prefers-reduced-motion`. Prefer GSAP
or Framer Motion? Every row/card is tagged with `data-stagger`, so you can
drive the animation yourself (see
[customization.md](./customization.md#animations)). Or run with no animation at
all — your call.

## Does it support virtualization?

Yes. A long plain list draws only the rows on screen,
[with nothing to add](./virtualization.md#how-it-works). Compose `virtualize()` for grouped rows, trees and server rows, and to tune
`estimateRowSize`, `estimateCardSize`, and `virtualOverscan`. Ant Design uses its
native virtual table mode through the same feature.

## How do I add URL-synced (shareable, deep-linkable) table state?

Compose `urlState()`. Search, sort, filters, and page sync to the URL through an
injectable adapter (browser History by default; pass a router adapter for
Next.js / react-router). Reloads, shared links, and back/forward restore the
exact view. See [url-state.md](./url-state.md).

## Which React table has a filter drawer with URL-synced state?

AdaptTable has both, one feature each: declarative filters render in an
anchored popover or a slide-in drawer (`filters(defs, { mode: "drawer" })`) with removable
chips, and `urlState()` keeps every filter, search, sort, and page value in the URL — so a
refresh or a shared link restores the exact view. It works the same for
client-side data and server-side fetching, rendered natively by Mantine, MUI,
Chakra, Ant Design, Radix, Base UI, or shadcn/ui. See
[filtering.md](./filtering.md) and [url-state.md](./url-state.md).

## Which React versions and bundlers are supported?

React **18+**. Every package ships dual ESM/CJS builds with `.d.ts` types
(verified with `publint --strict`), so it works with
Vite, Next.js, Remix, webpack, and friends. It's written in strict TypeScript.

## Does AdaptTable work with Next.js and server components?

Yes. It works with **Next.js (App or Pages Router), Remix, and Vite**. The
table is interactive, so render it inside a client component (`"use client"`
in the App Router) — you can still fetch in a server component and pass the
data in. `urlState({ adapter })` takes a router adapter for Next.js or react-router,
and falls back to the browser History API.

## Does it support realtime or websocket updates?

Yes — you own the socket. When a row changes, patch the array you already
pass as `data` with `applyRowPatches`. Sort, filters and selection survive.
See [realtime React data table](./realtime.md). A websocket that hits a row
someone is editing is a [conflict](./cell-editing.md#live-update-conflicts),
not that page.

## Is it accessible?

Yes — semantic table markup, `aria-sort` on sortable headers, labelled
selection checkboxes and icon buttons, and a keyboard-friendly UX. Every
adapter is audited with `axe` in CI, on both desktop and mobile layouts. See
[accessible React data table](./accessibility.md).

## How big is it / is it tree-shakeable?

Every package declares its side effects — none, or only its stylesheet in
`@adapttable/base-ui` — and ships ESM, so unused code is tree-shaken. You only install the one adapter you use; the headless core has
zero UI-kit dependencies.

The packed fixtures in `pnpm budget` measured these Rolldown min+gzip sizes
on 2026-12-26 with React and the UI kit external.

| What you import                            | min+gzip   |
| ------------------------------------------ | ---------- |
| `useFrontendData` + `useDataTable` (react) | 19.1 KiB   |
| every core export                          | 23.6 KiB   |
| `DataTable` from an adapter                | ~44–50 KiB |

The first row is the one to read: a working headless table with the React
binding costs less than everything core's main entry exports, because the parts
you never import never arrive. The every-export row imports the whole main entry at
once and measures 23.6 KiB.
It includes the composed session with one committed state and a staged
row-model evaluator, the sources, the store and the filter, sort and paging
models. Binding and kit machinery lives on `@adapttable/core/binding`, CSV and
the export writers on `@adapttable/core/export`, label resolution on
`@adapttable/core/locale`, aggregation on `@adapttable/core/grouping`, the grouping engines on `@adapttable/core/engine`, and each specialty engine (pivot, formula,
grouping, editing) on its own entry. It is not the download of a table. All eight React adapters
land within ~6 KiB of each other, so switching kits does not change what you
pay. Tree-shaking drops unused exports from an application bundle. Installing
a package still installs that package.

The third row is what composition buys. Every optional feature lives on its own
entry point, so a plain `DataTable` carries none of them: no drag machine, no
virtualizer, no export writer, no filter engine. Each one arrives with the
import that names it — `features={[grouping("team")]}` — and costs what it
weighs. A plain list long enough to be windowed by itself loads the row window
then, about 14 KiB more. [Feature composition](./features.md) has the detail.

These are not estimates. `pnpm budget` bundles each of those imports for real
and fails the build if one crosses its ceiling, and it checks this table against
what it just measured — so a figure here cannot drift from the build.

## How do I get started quickly?

```bash
npx @adapttable/cli init   # detects your UI kit and scaffolds a table
```

Or install an adapter directly, e.g. `pnpm add @adapttable/mantine`. See
[the Getting started guide](./getting-started.md).

## Is AdaptTable production-ready?

Yes. Core, the React, Vue and Angular bindings and their 30 kits are **stable**
and follow semantic versioning, so breaking changes ship only in a major
release. The AI and server packages are `0.x`, where a minor may carry one
([versioning](./versioning.md)). It is strict-TypeScript, dual
ESM/CJS with `.d.ts` types, axe-audited for accessibility in CI, and enforces
per-package coverage floors (adapter line floors 96–100%, branch floors
88–100%).

## What does AdaptTable not do?

Present-tense ceilings — data ownership, formula grammar, reorder policy,
virtualization, export caps, adapter size, SSR, kit coverage — live on
[limitations and boundaries](./limitations.md). Each claim there traces to
a test, a measurement, or a documented decision.

## When might another library fit better?

- You want a mature, deeply integrated spreadsheet-analytics product and are
  happy to licence it → **AG Grid Enterprise** or **MUI X Premium**. Their pivot
  UI, tool panels and range tooling arrive as one assembled surface you switch
  on. AdaptTable ships the same capabilities under MIT —
  [pivoting](./pivot.md), [cell-range selection, range clipboard and the fill
  handle](./cell-navigation.md), [tree data](./tree-data.md),
  [inline editing](./cell-editing.md) and
  [Excel (.xlsx) export](./customization.md#export) — but as parts you compose,
  with their prerequisites stated, rather than one spreadsheet product.
- You need a framework beyond React, Angular and Vue. Those three bindings
  and their supported kits are published on npm. See
  [Angular setup](./angular/getting-started.md) and
  [Vue setup](./vue/getting-started.md).
- You want the table to draw its own look rather than your design system's.
  Every AdaptTable adapter renders your UI kit's real components, which is the
  whole point of it — and the wrong trade if you would rather not own the
  theming at all.
