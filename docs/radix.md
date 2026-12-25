# Radix Themes React data table

`@adapttable/radix` draws AdaptTable with Radix Themes' own components: `Table`,
`Card`, `Popover`, `Dialog`, `Checkbox` and `Select`. It follows the surrounding
`<Theme>`.

## Install

```bash
pnpm add @adapttable/radix @adapttable/core @radix-ui/themes
```

With npm, write `npm install` in place of `pnpm add`. It works with
Radix Themes 3, with React 18 or 19.

## Application setup

Load the Themes stylesheet once and wrap the application in `<Theme>`:

```tsx
import "@radix-ui/themes/styles.css";
import { Theme } from "@radix-ui/themes";

<Theme>
  <App />
</Theme>;
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/radix";
import { filters } from "@adapttable/radix/filters";
import { selection } from "@adapttable/radix/selection";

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

- Appearance, accent and radius come from `<Theme>`, and `accentColor` tints the
  table's own accents.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a Radix `Card`.
- `slots` replaces the skeleton and the empty state, and `size` sets the size of
  the controls.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/radix/).

<!-- kit-clips: react/radix -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/radix/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/radix).
