---
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

React tables use more of their library's own components, and phone cards read at a glance.

- **Cards** open with the row's title (its first column with `mobileLabel: ""`) beside the select, tree and expand controls, list one field to a line with the label beside its value, and end with one line of buttons. A long value wraps, a selected card shows the kit's primary colour on its own border, and inline editors and group toggles are 44 px touch targets.
- **Mantine, MUI, Chakra, Radix and Ant Design** show saved views with the library's own tooltips, and spacing, corners and stacking follow the theme. A blocked row move shows its reason as text in the menu, on touch screens too.
- **Mantine, MUI, Chakra and Radix** draw the desktop table with the library's own table elements, measured on React 18 as on React 19.
- **MUI**: the row actions menu opens at its button on a raised surface, a blocked action states its reason as the entry's second line, and the selection and actions cells take the row's hover and selected tint.
- **Ant Design**: the command palette is a `Modal` and header filters a `Popover`. A row's checkbox carries `labels.selectRow` for screen readers, and a negative number keeps its sign in front in a right-to-left table.
- **Chakra** shows its `EmptyState`. **Radix** uses an `IconButton` and a `Badge` in grouping and sorting, with 44 px chips.
- **Base UI**: a pivot measure keeps its name, aggregation and buttons on one line. **shadcn**: the line that shows where a dragged row lands takes the theme's primary colour in a Tailwind CSS 4 app.
- The command palette fits a 320 px screen in Ant Design, Base UI and Unstyled.
- **Base UI** tables measure their rows, cards and scroll box on React 18 as on React 19.
- Sort numbers, aggregation chips and filter chips keep their spacing on the right side in right-to-left tables.
- The sort number of a shadcn header keeps its spacing on the right side in right-to-left tables.
- **Base UI and Radix**: a cell's select editor closes when you leave it without choosing.
- **MUI and Mantine**: a cell that refuses a tick says why beside the box, and MUI's multi-select editor shows its validation message.
- **Ant Design**: a boolean cell opened from the keyboard has the focus, so Space ticks it.
- **Mantine**: a blocked row action shows its reason on hover, with an icon or without.
- **Base UI, Chakra, Radix, MUI and Mantine**: a blocked button, in a row or on the selection bar, carries its reason itself, so it shows on hover and a screen reader reads it.
- **Radix, Base UI and MUI**: an action with `color: "red"`, `"danger"` or `"error"` is drawn as a destructive one, in a row, in its menu and on the selection bar.
- **Saved views**: one Escape closes one layer. It ends a rename, or clears the name typed for a new view, and the menu, dialog or drawer around the field closes on the next one.
- The number of selected rows is announced as it changes in every kit.
- Group and detail chevrons turn without an animation in Ant Design, Mantine, MUI and Unstyled for a reader who asked for less motion.
- A group's toggle and its checkbox say which group they act on: "Collapse group: Asia", "Select all: Asia".
- The density button is named with its value, "Density: Compact".
- The Columns and Saved views buttons tell a screen reader that they open a dialog. A column's eye and pin say their state once, in their name.
- The command palette scrolls the highlighted command into view and says when no command matches.
- Detail, group, tree and column group chevrons point the way the table reads and turn at once where motion is reduced.
- A sort by several columns is announced level by level in React.
- In the Columns panel of a React table, moving a column with the arrow keys says where it went: "Price moved to 3 of 6".
- In React, each field of a row or batch being edited is named after its column: "Edit cell: Price".
- On a phone, the sort direction button of a React table shows the direction it is named after.
- The multiple choice in a React header row opens a dialog named after its column, so a screen reader finds its checkboxes.
- In Unstyled and shadcn, an Escape that drops a word being composed leaves a header's filter open.
- Closed groups and rows point into the table right to left in Ant Design, Mantine, MUI and Unstyled, and Ant Design's group button names its group.
- In shadcn, a closed row's chevron points into the table right to left.
- In React, resizing a column with the arrow keys says its new width.
- **Radix**: stepping through the find matches leaves the focus on the match.
