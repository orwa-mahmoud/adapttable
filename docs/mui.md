# MUI React data table

`@adapttable/mui` draws AdaptTable with Material UI's own components: `Table`,
`Paper`, `Card`, `Popover`, `Drawer`, `Checkbox` and `TextField`. It follows
your MUI theme, and needs no MUI X licence.

Moving from MUI X DataGrid? See the
[migration guide](./migrate-from-mui-x-datagrid.md).

## Install

```bash
pnpm add @adapttable/mui @adapttable/core @mui/material @emotion/react @emotion/styled
```

With npm, write `npm install` in place of `pnpm add`. It works with
Material UI 6.1.2 or newer, 7, 8 or 9, with React 18 or 19.

## Application setup

The table works with the default theme. Wrap the application in `ThemeProvider`
to use your own:

```tsx
import { createTheme, ThemeProvider } from "@mui/material";

<ThemeProvider theme={createTheme()}>
  <App />
</ThemeProvider>;
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/mui";
import { filters } from "@adapttable/mui/filters";
import { selection } from "@adapttable/mui/selection";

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

- Dark mode follows the MUI theme.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is an MUI `Card`.
- `slots` replaces the skeleton and the empty state, and the table's size follows
  `density`.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/mui/).

<!-- kit-clips: react/mui -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/mui/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mui).
