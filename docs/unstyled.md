# Unstyled React data table for Tailwind and CSS

`@adapttable/unstyled` draws semantic HTML and ships no styles. Every part has a
`data-adapttable-part` name and a `classNames` key, for Tailwind or your own CSS.

## Install

```bash
pnpm add @adapttable/unstyled @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`. It works with
React 18 or 19.

## Application setup

There is no provider and no stylesheet. Style the parts with classes, as below, or
with CSS that selects their names:

```css
[data-adapttable-part="cell"] {
  padding: 0.5rem 0.75rem;
}
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/unstyled";
import { filters } from "@adapttable/unstyled/filters";
import { selection } from "@adapttable/unstyled/selection";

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
      classNames={{
        table: "w-full text-sm",
        headerCell: "px-3 py-2 text-start font-medium",
        row: "border-b data-[selected]:bg-blue-50",
        cell: "px-3 py-2",
      }}
    />
  );
}
```

Search, sorting, pages, URL state and the phone layout are built in. Filters,
selection and every other feature are imports you add to `features`:
[feature composition](./features.md) explains how. For rows that come from a
server, see [data tiers](./data-tiers.md).

## Theme, direction and phones

- State is on the elements: `data-selected` on a row, `data-sorted` on a sorted
  header, `data-density` and `data-mobile` on the root.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a card.
- `slots` replaces the skeleton and the empty state.

[Customization](./customization.md) lists the parts.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/tailwind/).

<!-- kit-clips: react/tailwind -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/tailwind/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/unstyled).
