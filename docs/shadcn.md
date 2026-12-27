# shadcn/ui React data table

`@adapttable/shadcn` is a styled table for a shadcn/ui application, in one
import. It draws native HTML with shadcn's classes and design tokens, so it
follows the theme you already have.

## Install

```bash
pnpm add @adapttable/shadcn @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`. It works with
React 18 or 19, Tailwind CSS, and shadcn/ui's CSS variables.

## Application setup

There is no provider to add. Tailwind must scan the package's classes, so name it
in your CSS entry. The path is relative to that file:

```css
@source "../node_modules/@adapttable/shadcn/dist/**/*.js";
```

An application without shadcn/ui also needs the colours the classes name:
[Get started](./getting-started.md) lists them.

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/shadcn";
import { filters } from "@adapttable/shadcn/filters";
import { selection } from "@adapttable/shadcn/selection";

interface Person {
  id: string;
  name: string;
  team: string;
}

const PEOPLE: Person[] = [
  { id: "1", name: "Ada Lovelace", team: "Core" },
  { id: "2", name: "Grace Hopper", team: "Data" },
];

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", filter: { type: "select", options: "auto" } },
];

const features = [filters<Person>([]), selection()];

export function PeopleTable() {
  return (
    <DataTable
      data={PEOPLE}
      columns={columns}
      rowKey={(person) => person.id}
      features={features}
    />
  );
}
```

Search, sorting, pages, URL state and the phone layout are built in. Filters,
selection and every other feature are imports you add to `features`:
[feature composition](./features.md) explains how. For rows that come from a
server, see [data tiers](./data-tiers.md).

## Theme, direction and phones

- Dark mode follows your Tailwind `dark:` strategy.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a shadcn-styled card.
- `classNames` restyles the parts you name and leaves the rest of the preset.
  `shadcnClassNames` is the whole class map.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/shadcn/).

<!-- kit-clips: react/shadcn -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/shadcn/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/shadcn).
