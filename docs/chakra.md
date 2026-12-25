# Chakra UI React data table

`@adapttable/chakra` draws AdaptTable with Chakra UI's own components: `Table`,
`Card`, `Popover`, `Drawer`, `Checkbox` and `NativeSelect`. It follows your
Chakra system.

## Install

```bash
pnpm add @adapttable/chakra @adapttable/core @chakra-ui/react @emotion/react
```

With npm, write `npm install` in place of `pnpm add`. It works with
Chakra UI 3.13 or newer, with React 18 or 19.

## Application setup

Wrap the application in `ChakraProvider`, with the built-in system or your own:

```tsx
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

<ChakraProvider value={defaultSystem}>
  <App />
</ChakraProvider>;
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/chakra";
import { filters } from "@adapttable/chakra/filters";
import { selection } from "@adapttable/chakra/selection";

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

- Dark mode follows Chakra's color mode, and `accentColor` tints the table's
  accents.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a Chakra card.
- `slots` replaces the skeleton and the empty state, and `size` sets the size of
  the controls.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/chakra/).

<!-- kit-clips: react/chakra -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/chakra/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/chakra).
