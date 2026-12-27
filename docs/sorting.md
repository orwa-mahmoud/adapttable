# React table sorting — multi-column, server-side & URL-synced

▶ **Try it live:** [open a Mantine starter in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine?file=src%2FApp.tsx) — this page's feature is already wired in `src/App.tsx` (`sortable` columns + `multiSort()` — shift-click a second header); edit it in the browser, no install. [Other UI kits →](./getting-started.md#try-it-in-stackblitz)

Mark a column `sortable` and header clicks cycle it ascending → descending → cleared, and with [`urlState()`](./url-state.md) the order is in the URL, so reloads and shared links restore it. Multi-column sorting is one feature import: `multiSort()` from `@adapttable/<kit>/multi-sort`.

## Example

```tsx
import {
  type ColumnDef,
  DataTable,
  useFrontendData,
} from "@adapttable/mantine"; // or mui, chakra, antd, radix, shadcn, unstyled
import { multiSort } from "@adapttable/mantine/multi-sort";

interface Person {
  id: string;
  name: string;
  team: string;
  hiredAt: string;
  rating: number | null;
}

const people: Person[] = [
  {
    id: "1",
    name: "Amira Hassan",
    team: "Platform",
    hiredAt: "2021-03-15",
    rating: 4.6,
  },
  {
    id: "2",
    name: "Tom Becker",
    team: "Design",
    hiredAt: "2022-11-01",
    rating: null,
  },
  {
    id: "3",
    name: "Lina Park",
    team: "Platform",
    hiredAt: "2019-07-20",
    rating: 4.9,
  },
  {
    id: "4",
    name: "Sam Ortiz",
    team: "Design",
    hiredAt: "2023-02-08",
    rating: 4.1,
  },
];

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", sortable: true },
  // Formatted cell + sortValue: sort by the real date, not the display string.
  {
    key: "hiredAt",
    accessor: (r) => new Date(r.hiredAt).toLocaleDateString(),
    sortValue: (r) => r.hiredAt,
    sortable: true,
  },
  // null ratings always sort last, ascending or descending.
  { key: "rating", sortable: true },
];

export function People() {
  // `defaults` sets the initial sort; the URL overrides it once the user sorts.
  const source = useFrontendData({
    data: people,
    columns,
    defaults: { sortLevels: [{ key: "name", dir: "asc" }] },
  });
  return (
    <DataTable
      source={source}
      columns={columns}
      rowKey={(r) => r.id}
      features={[multiSort()]} // shift-click chains a second column
    />
  );
}
```

## How it works

- A header click cycles the column inactive → ascending → descending → cleared. A click on a different column starts it ascending.
- Frontend tier (`data` / `useFrontendData`): rows are compared by `sortValue`, falling back to `formatValue`, `exportValue`, then the key's data path. Numbers and booleans compare numerically, everything else by locale-aware string comparison; the sort is stable.
- A column that shows a number as text through `formatValue`, such as `$1,200`, is compared by that text, so `$1,200` comes before `$90`. Give it `sortValue: (row) => row.price` to sort by the number; without one, a development warning names the column.
- `null` / `undefined` / `NaN` always sort last — in both directions. A descending sort never flips the blanks to the top.
- The sort is one list, `sortLevels`: one level for a single sort, several with `multiSort()` composed, empty for none. A table with [`urlState()`](./url-state.md) keeps it in the URL as `sort=name:asc,hiredAt:desc`. `defaults` apply only while the URL is silent; clearing a defaulted sort writes an empty `sort=` so it does not come back.
- `multiSort()` adds shift-click (or shift-Enter): each shift-click adds the column to the chain or advances it (asc → desc → removed). The first shift-click keeps the current sort as level one, so click Name then shift-click Salary sorts Name → Salary. Chained headers expose a 1-based `data-sort-index` for the order badge. A plain click resets the chain back to a single sort.
- Server tier (`useServerData` / `useQuerySource`): the table only emits the state as `query.sortLevels`. Your backend does the comparing; `sortValue` is unused.

## Options

| Prop            | Type                                                       | Default                      | Description                                                                        |
| --------------- | ---------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| `sortable`      | `boolean` (per `ColumnDef`)                                | `false`                      | Enable sorting for the column.                                                     |
| `sortValue`     | `(row) => SortableValue` (per `ColumnDef`)                 | the generated accessor value | Primitive extractor for the client-side comparator. Unused for server-sorted data. |
| `multiSort()`   | factory from `@adapttable/<kit>/multi-sort`                | off                          | Multi-column sorting via shift-click / shift-Enter.                                |
| `getSortValue`  | `(row, columnKey) => SortableValue` (on `useFrontendData`) | —                            | One sort-key extractor for the whole row; wins over per-column `sortValue`.        |
| `defaults`      | `Partial<TableQueryParams> & { extra? }`                   | —                            | Initial sort (`sortLevels`) on the table or a source builder; URL values win.      |
| `sortByOptions` | `SortByOption[]`                                           | —                            | Options for the **Sort by** select of [`cards()`](./mobile.md).                    |

## Notes

- `defaults` works both as a `<DataTable>` prop and as an option on the source builders — `defaults={{ sortLevels: [{ key: "name", dir: "asc" }] }}` sorts the zero-ceremony `data` tier at first (explicit URL state wins).
- A column whose accessor returns JSX sorts by its data path unless it sets `sortValue` (or `formatValue` / `exportValue`); without `sortValue` a development warning fires. A sort key that matches no column warns too.
- Links with `sortBy=name&sortDir=desc`, as earlier versions wrote them, open with that sort.
- In multi-sort, ties at level N fall through to level N+1; rows that tie on every level keep their original order.

To sort from a control of your own, bind it with `useSort` — see
[host-drawn controls](./host-controls.md).

See it live in the [demo](https://adapttable.orwamahmoud.com/react/demo/).
