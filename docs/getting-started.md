# Get started with AdaptTable — React table for your UI kit

AdaptTable is a headless, UI-agnostic React data table. Pick the adapter for
your design system and you get a styled, sortable, paginated table with RTL
and dark mode. Search, phone cards, URL-synced state and the rest are features
you add with one import each.

## Install

The fastest path is the CLI — it detects your UI kit from `package.json`,
prints the install command, and scaffolds a starter `src/PeopleTable.tsx`:

```bash
npx @adapttable/cli init
```

Nothing to install yet? [Open the live demo](https://adapttable.orwamahmoud.com/react/demo/)
and use it, or open a live starter in
[StackBlitz (Mantine)](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine)
— or [any other kit](#try-it-in-stackblitz).

A plain adapter `DataTable` is 44–50 KiB min+gzip (packed fixtures measured
2026-12-26 with React and the kit external). See the method and the rest of
the grid in the [FAQ](./faq.md#how-big-is-it--is-it-tree-shakeable).

Or install manually: `@adapttable/core`, the adapter for your kit, and the
kit's own packages (peer dependencies — skip what you already have).
`react` / `react-dom` 18 or 19 are peers everywhere.

```bash
# Mantine
pnpm add @adapttable/core @adapttable/mantine @mantine/core @mantine/hooks

# Material UI
pnpm add @adapttable/core @adapttable/mui @mui/material @emotion/react @emotion/styled

# Chakra UI (v3)
pnpm add @adapttable/core @adapttable/chakra @chakra-ui/react @emotion/react

# Ant Design
pnpm add @adapttable/core @adapttable/antd antd

# Radix Themes
pnpm add @adapttable/core @adapttable/radix @radix-ui/themes

# Base UI
pnpm add @adapttable/core @adapttable/base-ui @base-ui/react

# shadcn/ui — one import, pre-wired with the shadcn class preset
pnpm add @adapttable/core @adapttable/shadcn

# Tailwind / unstyled — bring your own classes
pnpm add @adapttable/core @adapttable/unstyled
```

With npm, write `npm install` in place of `pnpm add`. Mantine 9 needs React
19.2 or newer; on React 18 install `@mantine/core@^8 @mantine/hooks@^8`.

Every kit depends on `@adapttable/react`, so it is always installed — but a
package manager with a strict layout (pnpm by default) lets you import only
what your own `package.json` lists. Importing a hook such as
`useDensityUrlState` or `useHighlight` from `@adapttable/react` then needs it
added too:

```bash
pnpm add @adapttable/react
```

Keep it on the version your kit pins, which `pnpm why @adapttable/react`
shows.

## Supported versions

| Dependency        | Supported range                                                       |
| ----------------- | --------------------------------------------------------------------- |
| React / React DOM | `^18.0.0 \|\| ^19.0.0` (CI-tested on 18.3 / 19.0 / 19.2)              |
| Mantine           | `^7.2.0 \|\| ^8 \|\| ^9`                                              |
| MUI               | `^6.1.2 \|\| ^7 \|\| ^8 \|\| ^9`                                      |
| Chakra UI         | `^3.13.0`                                                             |
| Ant Design        | `^6`                                                                  |
| Radix Themes      | `^3`                                                                  |
| Base UI           | `^1.6.0`                                                              |
| Node.js           | `>=22.12.0` (packed releases are CI-tested on Node 22.12 and Node 24) |

Each floor is the lowest version the adapter actually runs on — verified
by automated install-and-render probes, not guesswork.

## Production builds

For a Vite app, run `vite build` with its production minifier. Vite 8 uses
Oxc by default. Serve the generated JavaScript and CSS with Brotli where your
host supports it, with gzip for clients that request it. Configure the host
to send the negotiated `Content-Encoding` and `Vary: Accept-Encoding`.
See the [Vite production guide](https://vite.dev/guide/build) and
[HTTP compression guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression).

In the 4.3.0 Mantine showcase with 100 rows and 10 columns, switching Vite 8
from esbuild to Oxc changed initial JavaScript transfer from 621 to 608 KiB
with gzip. Serving the same Oxc build with Brotli brought it to 529 KiB.
Across five cold runs per configuration in Chromium (4× CPU slowdown,
100 ms latency, 180 KiB/s download), that encoding change moved the median
first usable rows from 6.17 to 5.69 s on desktop and 6.50 to 6.04 s on mobile.
These measurements include the showcase and its UI kit.

## Provider setup

Each adapter renders with its UI kit's own components, so your app needs that
kit's provider once at the root — exactly as the kit's docs describe.

**Mantine**

```tsx
// main.tsx — once per app, straight from Mantine's own setup guide.
import "@mantine/core/styles.css";
import { MantineProvider } from "@mantine/core";

<MantineProvider>
  <App />
</MantineProvider>;
```

**Material UI** — works with the default theme out of the box; wrap in
`ThemeProvider` to customize:

```tsx
import { createTheme, ThemeProvider } from "@mui/material";

<ThemeProvider theme={createTheme()}>
  <App />
</ThemeProvider>;
```

**Chakra UI** (v3) — the provider takes a system; use the built-in
`defaultSystem` or your own:

```tsx
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

<ChakraProvider value={defaultSystem}>
  <App />
</ChakraProvider>;
```

**Ant Design** — works without a provider; add `ConfigProvider` for theme or
locale:

```tsx
import { ConfigProvider } from "antd";

<ConfigProvider>
  <App />
</ConfigProvider>;
```

**Radix Themes** — import the Themes stylesheet once and wrap the app in
`<Theme>`:

```tsx
import "@radix-ui/themes/styles.css";
import { Theme } from "@radix-ui/themes";

<Theme>
  <App />
</Theme>;
```

**Base UI** — no provider and no stylesheet to import: `@adapttable/base-ui`
adds its minimal chrome CSS to the page when the table loads.
`@adapttable/base-ui/styles.css` holds the same rules for an app that loads
its CSS from files.

**shadcn/ui** — no provider. `@adapttable/shadcn` is the unstyled adapter
pre-wired with the shadcn class preset, so it inherits your app's existing
shadcn/ui theme (its CSS variables + Tailwind config) automatically. Tailwind
must scan the adapter's classes, so add this to your CSS entry (the path is
relative to that CSS file):

```css
@source "../node_modules/@adapttable/shadcn/dist/**/*.js";
```

Without it the table renders cramped and unstyled.

An app that has no shadcn/ui yet also needs Tailwind CSS 4 and the colours
the preset names. Add Tailwind and its Vite plugin:

```bash
pnpm add -D tailwindcss @tailwindcss/vite
```

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

Then define the shadcn/ui colours in the CSS file your entry imports:

```css
/* src/index.css */
@import "tailwindcss";
@source "../node_modules/@adapttable/shadcn/dist/**/*.js";

@theme {
  --color-background: hsl(0 0% 100%);
  --color-foreground: hsl(0 0% 3.9%);
  --color-card: hsl(0 0% 100%);
  --color-card-foreground: hsl(0 0% 3.9%);
  --color-popover: hsl(0 0% 100%);
  --color-popover-foreground: hsl(0 0% 3.9%);
  --color-muted: hsl(0 0% 96.1%);
  --color-muted-foreground: hsl(0 0% 45.1%);
  --color-border: hsl(0 0% 89.8%);
  --color-input: hsl(0 0% 89.8%);
  --color-primary: hsl(0 0% 9%);
  --color-primary-foreground: hsl(0 0% 98%);
  --color-accent: hsl(0 0% 96.1%);
  --color-accent-foreground: hsl(0 0% 9%);
  --color-destructive: hsl(0 72% 51%);
  --color-ring: hsl(0 0% 63.9%);
}
```

**Unstyled** — no provider and no stylesheet. It renders semantic HTML with
`data-adapttable-part` and `className` hooks for your own CSS or Tailwind. A
few rules give the table its lines and spacing; the
[unstyled starter](https://github.com/orwa-mahmoud/adapttable/tree/main/starters/unstyled)
has a longer stylesheet:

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

## Your first table

Pass `data`, declare columns, and compose what the table should do:

```tsx
// or import from "@adapttable/mui", "@adapttable/chakra", "@adapttable/antd",
// "@adapttable/radix", "@adapttable/base-ui", "@adapttable/shadcn",
// "@adapttable/unstyled" — same props everywhere.
import { DataTable } from "@adapttable/mantine";
import { cards } from "@adapttable/mantine/cards";
import { filters } from "@adapttable/mantine/filters";
import { search } from "@adapttable/mantine/search";
import { urlState } from "@adapttable/mantine/url-state";

interface Person {
  id: string;
  name: string;
  role: string;
  status: string;
  hiredAt: string;
}

const PEOPLE: Person[] = [
  {
    id: "1",
    name: "Ada Lovelace",
    role: "Engineer",
    status: "active",
    hiredAt: "2021-03-01",
  },
  {
    id: "2",
    name: "Alan Turing",
    role: "Founder",
    status: "active",
    hiredAt: "2019-06-15",
  },
  {
    id: "3",
    name: "Grace Hopper",
    role: "Admiral",
    status: "retired",
    hiredAt: "2018-01-20",
  },
];

export function PeopleTable() {
  return (
    <DataTable
      data={PEOPLE}
      columns={[
        { key: "name", sortable: true },
        { key: "role" },
        { key: "status", filter: { type: "select", options: "auto" } },
        { key: "hiredAt", filter: "dateRange" },
      ]}
      rowKey={(r) => r.id}
      features={[search(), filters([]), cards(), urlState()]}
    />
  );
}
```

Search, filters, phone cards, the view in the URL, selection with bulk actions, and
every other feature are opt-in imports composed in `features={[...]}`. Column `filter` declarations need the
filters feature — `filters([])` when
every filter lives on a column, or pass standalone defs to the factory (below).
See [feature composition](./features.md).

What that gives you: search, sorting, pagination (paged on desktop, infinite
scroll on mobile), state in the URL (reload-safe, shareable links), empty/loading
states, a mobile card layout, and a filter
form built from those `filter` declarations with kit-native widgets — each
filter also drives its own removable chip, URL parsing, and row predicate.

- Headers auto-derive from keys (`hiredAt` → "Hired At"); pass `header` to
  control the text in any language.
- Dot-path keys reach nested values: `{ key: "department.name" }`.
- Filters that aren't columns go in a table-level array:

```tsx
<DataTable
  data={PEOPLE}
  columns={columns}
  rowKey={(r) => r.id}
  features={[
    filters([
      {
        key: "companyId",
        type: "select",
        label: "Company",
        options: companies,
      },
      { key: "budget", type: "numberRange" },
    ]),
  ]}
/>
```

## Every kit in the live demo

Flip between [Mantine](https://adapttable.orwamahmoud.com/react/demo/?kit=mantine) · [MUI](https://adapttable.orwamahmoud.com/react/demo/?kit=mui) ·
[Chakra](https://adapttable.orwamahmoud.com/react/demo/?kit=chakra) · [Ant Design](https://adapttable.orwamahmoud.com/react/demo/?kit=antd) ·
[Radix](https://adapttable.orwamahmoud.com/react/demo/?kit=radix) · [Base UI](https://adapttable.orwamahmoud.com/react/demo/?kit=base-ui) ·
[shadcn](https://adapttable.orwamahmoud.com/react/demo/?kit=shadcn) · [Tailwind](https://adapttable.orwamahmoud.com/react/demo/?kit=tailwind) on the same data,
and toggle grouping and inline editing while you are there.

<video src="https://adapttable.orwamahmoud.com/media/core/tour.mp4" poster="https://adapttable.orwamahmoud.com/media/core/poster.png?v=2" controls playsinline preload="none" width="1500" height="1065" style="width:100%;height:auto;aspect-ratio:1500/1065;border-radius:8px"></video>

## Try it in StackBlitz

Prefer to try before installing? Each starter is a minimal Vite app — one table
on a demo dataset — that boots in the browser with no local setup. Every
starter composes the same features from its own kit: column filters with chips,
a drag-to-group panel with subtotals, the column menu, resizing, multi-column
sort, cell navigation, inline editing with undo and redo, and CSV export. Pick
your kit:

- [Mantine](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine)
- [Material UI](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mui)
- [Chakra UI](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/chakra)
- [Ant Design](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/antd)
- [Radix Themes](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/radix)
- [Base UI](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/base-ui)
- [shadcn/ui](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/shadcn)
- [Unstyled, with your own CSS](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/unstyled)
- [Unstyled with Tailwind](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/unstyled-tailwind)

The source for each lives in
[`starters/`](https://github.com/orwa-mahmoud/adapttable/tree/main/starters).

## Where next

- [Columns](./columns.md) — headers, custom cells, the Columns menu
  (show/hide, reorder, pin), resizing.
- [Inline cell editing](./cell-editing.md) — compose `editing()`, kit-native
  editors, keyboard flow.
- [Row reordering](./row-reordering.md) — opt-in `rowReorder()`, Space-lift
  keyboard, dataset-relative indices.
- [Row pinning](./row-pinning.md) — sticky top and bottom rows, `{ top, bottom }` ids
- [Pinned summary rows](./pinned-summary-rows.md) — host-owned totals outside the row model
- [Row and column spanning](./row-spanning.md) — `cellSpan()`, one cell list per row
- [Full-width and separator rows](./full-width-rows.md) — `extraRows`, host-injected slots
- [Row styling and heights](./row-styling.md) — `rowStyle`, `rowHeight`, variable-height virtualizer
- [Filtering](./filtering.md) — every filter type, options sources, chips,
  popover vs drawer.
- [Data tiers](./data-tiers.md) — server data without a query library
  (`useServerData`), or full control via `source` and TanStack Query.
- [Demo](https://adapttable.orwamahmoud.com/react/demo/) — every adapter,
  live.

Full surface: [API reference](./api.md) ·
[core concepts](./concepts.md).
