# Mantine React data table

`@adapttable/mantine` draws AdaptTable with Mantine's own components: `Table`,
`Paper`, `Card`, `Popover`, `Drawer`, `Checkbox`, `Select` and `Pagination`. It
follows your Mantine theme, and adds no styling system of its own.

Moving from mantine-datatable? See the
[migration guide](./migrate-from-mantine-datatable.md).

## Install

```bash
pnpm add @adapttable/mantine @adapttable/core @mantine/core @mantine/hooks
```

With npm, write `npm install` in place of `pnpm add`. It works with
Mantine 7.2, 8 or 9, with React 18 or 19. Mantine 9 needs React 19.2 or newer.

## Application setup

Load Mantine's stylesheet once and wrap the application in `MantineProvider`:

```tsx
import "@mantine/core/styles.css";
import { MantineProvider } from "@mantine/core";

<MantineProvider>
  <App />
</MantineProvider>;
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/mantine";
import { filters } from "@adapttable/mantine/filters";
import { selection } from "@adapttable/mantine/selection";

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

- Dark mode follows Mantine's color scheme.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a Mantine `Card`.
- `classNames` styles the root, toolbar, table, card and footer, and `slots`
  replaces the skeleton, the empty and no-results states and the error view.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/mantine/).

<!-- kit-clips: react/mantine -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/mantine/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine).
