---
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/i18n": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

The controls of a React table say more to a screen reader, and the keyboard stays in the table.

- A group's toggle and its checkbox name their group ("Collapse group: Asia", "Select all: Asia"), the density button its value ("Density: Compact"), and each field of a row or batch being edited its column ("Edit cell: Price").
- The Columns and Saved views buttons announce a dialog. A column's eye and pin say their state once, in their name: a stylesheet that reads `aria-pressed` on them reads `data-active` instead.
- Moving a column with the arrow keys says where it stands now, "Price moved to 3 of 8", and resizing one says its new width, in all 20 languages.
- A sort by several columns is announced level by level: "Sorted by Name, ascending. Sorted by Age, descending".
- The number of selected rows is announced as it changes.
- The command palette scrolls the highlighted command into view and says when no command matches.
- On a phone, the sort direction button shows the direction it is named after.
- The multiple choice in a header row opens a dialog named after its column, and MUI's text filter box is named after its filter.
- Removing a filter chip, a grouping or a saved view, clearing the selection and closing find keep the keyboard focus in the table.
- Focus also stays near after a condition of the AND/OR builder or a pivot field is removed, a batch is saved or dropped, and a row's editing ends, also while a select's list is open. A pivot field keeps the focus as its buttons move it, and focus returns to where the reader was once a change of the assistant is decided.
- One Escape closes one layer: a select's open list before the Columns menu or header filter around it, the command palette before a panel under it, and the Columns or Saved views menu before a dialog around the table.
- A command of the palette can move the focus, and the focus stays where the command puts it.
- The Columns, Saved views, Filters and header filter panels take the focus when they open in Ant Design, Mantine, MUI, Unstyled and shadcn, so Tab goes on inside them, and Escape gives it back to their button.
- The row move menu is walked with the arrow keys in Ant Design, Unstyled and shadcn, and the question before a move opens with the focus on the answer that keeps the row, in Mantine too.
- Unstyled and shadcn's row actions menu gives the focus back to its button when an entry is chosen.
- In Unstyled and shadcn, the row move menu closes after a move, and a press outside cancels its question. The menu and the choices of a header's filter row are no longer cut off by a short table.
- A server-rendered React table with `fullscreen()` hydrates without a mismatch.
- Ant Design's row actions menu takes the focus when it opens, is walked with the arrow keys and gives the focus back to its button. Its entries are 44 px targets on a card.
- The Saved views menu says "Saved views could not be updated", in all 20 languages, when a view could not be saved or deleted; `labels.savedViewsError` changes the words and `classNames.viewsError` styles the line in Unstyled and shadcn. `SavedViewsPanel` shows the same line when it is given the `error` of `useSavedViews`.
