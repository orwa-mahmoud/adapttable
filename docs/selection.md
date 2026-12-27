# React table row selection & bulk actions — checkbox, keyboard, URL-synced

▶ **Try it live:** [open a Mantine starter in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine?file=src%2FApp.tsx) — a real AdaptTable you can edit in the browser, no install. [Other UI kits →](./getting-started.md#try-it-in-stackblitz)

Import `bulkActions` from `@adapttable/<kit>/bulk-actions` and compose it in
`features` — checkboxes on every row, a tri-state header checkbox, and a
selection toolbar with your action buttons. The import and `features` entry
are the switch; there is no `bulkActions` table prop. See
[feature composition](./features.md).

## Example

```tsx
// or import from "@adapttable/mui", "@adapttable/chakra", "@adapttable/antd",
// "@adapttable/radix", "@adapttable/shadcn", "@adapttable/unstyled" — same props everywhere.
import {
  type BulkAction,
  DataTable,
  type RowAction,
} from "@adapttable/mantine";
import { bulkActions } from "@adapttable/mantine/bulk-actions";
import { rowActions } from "@adapttable/mantine/row-actions";
import { selection } from "@adapttable/mantine/selection";

interface Person {
  id: string;
  name: string;
  role: string;
  status: string;
}

const PEOPLE: Person[] = [
  { id: "1", name: "Ada Lovelace", role: "Engineer", status: "active" },
  { id: "2", name: "Alan Turing", role: "Founder", status: "active" },
  { id: "3", name: "Grace Hopper", role: "Admiral", status: "retired" },
];

// Per-row: trailing buttons on each desktop row / mobile card.
const rowActionDefs: RowAction<Person>[] = [
  { key: "edit", label: "Edit", onClick: (row) => console.log("edit", row.id) },
];

// Bulk: buttons in the selection toolbar, fired with the selected ids.
const bulkActionDefs: BulkAction[] = [
  {
    key: "archive",
    label: "Archive",
    onClick: (ids, { allMatching, total }) => {
      if (allMatching) console.log(`archive all ${total} matching rows`);
      else console.log("archive", ids);
    },
  },
  {
    key: "delete",
    label: "Delete",
    color: "red",
    confirm: {
      title: "Delete people",
      message: (count) => `Delete ${count} people? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    },
    onClick: (ids) => console.log("delete", ids),
  },
];

export function PeopleTable() {
  return (
    <DataTable
      data={PEOPLE}
      columns={[
        { key: "name", sortable: true },
        { key: "role" },
        { key: "status" },
      ]}
      rowKey={(r) => r.id}
      features={[
        selection({ onSelectionChange: (ids) => console.log("selected", ids) }),
        rowActions(rowActionDefs),
        bulkActions(bulkActionDefs),
      ]}
    />
  );
}
```

## How it works

- `bulkActions(actions)` is the switch: composing it enables the checkbox
  column, the header tri-state (all / some / none of the visible rows), and
  the bulk bar that appears once at least one row is selected.
  `selection()` alone adds the checkbox column with no bulk bar, and carries the
  selection's options: `selection(options)`, from
  `@adapttable/<kit>/selection`. Cells and columns are selected apart from rows —
  see [cell navigation](./cell-navigation.md#what-the-selection-adds-up-to).
- **`RowAction` vs `BulkAction`**: a row action runs on one row
  (`onClick(row)`, `confirm.message(row)`); a bulk action runs on the
  selection (`onClick(ids, context)`, `confirm.message(count)`).
- **Select all on the page vs all N matching**: the header checkbox selects
  the visible page. When the whole page is selected and more rows match, a
  Gmail-style banner offers "Select all N matching"; accepting widens the
  scope and your action receives `BulkActionContext` —
  `{ allMatching: true, total }` — so you act on the whole filtered set
  server-side, not just the page `ids`. Any explicit toggle narrows the scope
  back to concrete ids. The banner appears when the table can name the whole
  matching set — client data, or a server source that reports `total`.
- **Confirmation sized by scope**: a bulk action's `confirm.message(count)`
  receives `context.total` when all-matching is active, the page ids count
  otherwise. The dialog goes through the table's `confirm` handler
  (`window.confirm` by default); `danger: true` marks it destructive.
- **Controlled or uncontrolled**: omit `selectedIds` from `selection()` and
  the table owns the selection (`onSelectionChange` is then an observer).
  Pass `selectedIds` and it becomes controlled — apply `onSelectionChange`
  requests to your state to accept them, the same split as `columnLayout`.
- Selection is keyed by id (`getId`, defaulting to `rowKey`), so it
  survives page, sort, and page-size changes — and resets automatically when
  the result _set_ changes (a new search term, different filter values, or a
  grouping change).

## Options

| Factory / prop                   | Type                       | Default          | Description                                                                                                                                                                                                                    |
| -------------------------------- | -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bulkActions(actions)`           | `BulkAction[]`             | —                | Factory from `@adapttable/<kit>/bulk-actions`; composing it turns on row selection and mounts the bulk bar with these buttons.                                                                                                 |
| `rowActions(actions, handlers?)` | `RowAction<TRow>[]`        | —                | Factory from `@adapttable/<kit>/row-actions`; trailing per-row actions, independent of selection. `handlers` add Add / Duplicate / Delete — see [row actions](./row-actions.md).                                               |
| `rowActionsLayout`               | `RowActionsLayout`         | `"buttons"`      | Omit or `"buttons"` for the strip; `"menu"` for a 3-dot menu.                                                                                                                                                                  |
| `renderRowActions`               | `RowActionsRenderer<TRow>` | —                | Replace the trailing actions cell; wins over `rowActionsLayout`.                                                                                                                                                               |
| `selection(options?)`            | `SelectionFeatureOptions`  | —                | Factory from `@adapttable/<kit>/selection`; turns on row selection and carries its options below.                                                                                                                              |
| `selectedIds`                    | `readonly string[]`        | — (uncontrolled) | `selection()` option: controlled selection ids.                                                                                                                                                                                |
| `onSelectionChange`              | `(ids: string[]) => void`  | —                | `selection()` option. Uncontrolled: observer for every change — once on mount with the (empty) initial set, per toggle/select-all, and on the automatic reset when search or a filter changes. Controlled: the change request. |
| `getId`                          | `(row: TRow) => string`    | `rowKey`         | `selection()` option: the id a row is selected by when it must differ from the React key.                                                                                                                                      |
| `confirm`                        | `ConfirmHandler`           | `window.confirm` | Confirmation handler for actions with a `confirm` block; pass your own for a styled dialog.                                                                                                                                    |

## Notes

- `BulkAction.onClick(ids, context)` may return a promise: the button shows a
  loading state, other bulk buttons disable while it runs, and the selection
  clears after a successful run.
- `BulkAction.disabledReason(ids)` returns a non-empty string to grey the
  button out _and_ explain why (shown as its tooltip). Row actions have
  `disabledReason(row)`, `isDisabled(row)`, and `isHidden(row)`.
- Both action types take `icon` and `color`. A `RowAction` with
  `editsRow: true` opens row edit mode and carries no `onClick` (see
  [cell editing](./cell-editing.md#opening-the-row-from-your-own-pencil)).
- The per-action `confirm` block is
  `{ title, message, confirmLabel, danger? }` — all strings pre-translated.
  Your `confirm` handler receives the full `ConfirmRequest` (including
  `cancelLabel` and `onConfirm`).
- With [`tableAgent`](./agent-capabilities.md#row-and-bulk-actions)
  composed, each row and bulk action is also an agent capability
  (`rowAction.<key>`, `bulkAction.<key>`) under the table's approval policy;
  `ai: false` on an action keeps it away from the agent, and `ai.approval`
  overrides the policy for that action.
- The selection toolbar's strings (`selectedCount`, `selectAllMatching`,
  `allMatchingSelected`, …) are overridable via the `labels` prop.
- Headless consumers can reuse the same machinery: `useSelection` (with a
  `resetKey`, and `enabled: false` to read no row ids while selection is off)
  and `useBulkActionRunner` are exported from `@adapttable/react`;
  `runRowAction` from `@adapttable/core`.

See it live in the [selection demo](https://adapttable.orwamahmoud.com/react/demo/mantine/selection/).
