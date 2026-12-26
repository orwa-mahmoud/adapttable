# @adapttable/react

A data table in your own React markup. `useDataTable` gives you the rows, the state and the
props for each element, and you write the `<table>`. Search, sorting, filters, pages,
selection and shareable links are done.

**[Headless guide](https://adapttable.orwamahmoud.com/react/headless/)** · **[Live demo](https://adapttable.orwamahmoud.com/react/demo/tailwind/)** · **[API](https://adapttable.orwamahmoud.com/react/api/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: react/tailwind grouping -->

**Grouping**: fold the groups and change their order

[![Tailwind data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/react/tailwind/grouping-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/grouping/)

<!-- /clips -->

```bash
pnpm add @adapttable/react @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`.

For a finished table, install the package of your UI kit: [`@adapttable/mantine`](https://www.npmjs.com/package/@adapttable/mantine),
[`@adapttable/mui`](https://www.npmjs.com/package/@adapttable/mui), [`@adapttable/chakra`](https://www.npmjs.com/package/@adapttable/chakra), [`@adapttable/antd`](https://www.npmjs.com/package/@adapttable/antd), [`@adapttable/radix`](https://www.npmjs.com/package/@adapttable/radix), [`@adapttable/base-ui`](https://www.npmjs.com/package/@adapttable/base-ui),
[`@adapttable/shadcn`](https://www.npmjs.com/package/@adapttable/shadcn), or [`@adapttable/unstyled`](https://www.npmjs.com/package/@adapttable/unstyled) for Tailwind and your own CSS.

## Usage

```tsx
import {
  type ColumnDef,
  useDataTable,
  useFrontendData,
} from "@adapttable/react";

interface Person {
  id: string;
  name: string;
  team: string;
}

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", sortable: true },
];

export function PeopleTable({ people }: { people: Person[] }) {
  const source = useFrontendData({ data: people, columns });
  const table = useDataTable({ source, columns, rowKey: (row) => row.id });

  return (
    <>
      <input {...table.getSearchInputProps()} />
      <table {...table.getTableProps()}>
        <thead>
          <tr {...table.getHeaderRowProps()}>
            {table.columns.map((column) => (
              <th key={column.key} {...table.getHeaderCellProps(column)}>
                <button {...table.getSortButtonProps(column)}>
                  {column.header}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={table.getRowKey(row)} {...table.getRowProps(row, index)}>
              {table.columns.map((column) => (
                <td key={column.key} {...table.getCellProps(column)}>
                  {table.getCellContent(column, row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
```

The [headless guide](https://adapttable.orwamahmoud.com/react/headless/) adds pages, selection and filters. Swap `useFrontendData` for
`useServerData` or `useQuerySource` and the same table reads [from your backend](https://adapttable.orwamahmoud.com/data-tiers/).

## See it work

This package draws no controls. The clips show it under the native HTML kit, [`@adapttable/unstyled`](https://www.npmjs.com/package/@adapttable/unstyled).

<!-- clips: react/tailwind filtering editing pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Tailwind data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/tailwind/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/filtering/)

**Editing**: double-click a cell, change it, undo it

[![Tailwind data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/react/tailwind/editing-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Tailwind data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/react/tailwind/pivot-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/pivot/)

<!-- /clips -->

## API

- `useDataTable` — prop-getters and headless table state
- `useFrontendData` / `useServerData` / `useQuerySource` — sources
- `useTableEngine` (from `@adapttable/react/adapter`) — subscribe to a `TableEngine` from `@adapttable/core`
- `ColumnDef` — React column (extends core `ColumnModel`)
- Chrome components and feature providers — `@adapttable/react/adapter`,
  `@adapttable/react/features`

## For adapter authors

Adapter authors can spread `mobileCardRegionProps` from
`@adapttable/react/adapter` on the native `<section>` that owns a mobile
card list’s overflow. It supplies the localized region name and the Tab stop
for bounded lists; kit controls, card markup, styles and scroll refs remain
with the adapter.

[Building an adapter](https://adapttable.orwamahmoud.com/react/building-an-adapter/) covers the rest.

## Documentation

[Headless rendering](https://adapttable.orwamahmoud.com/react/headless/) · [Getting started](https://adapttable.orwamahmoud.com/react/getting-started/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires React and React DOM 18 or 19.
Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
