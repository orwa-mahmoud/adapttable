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
- **Mantine, MUI, Chakra and Radix** draw the desktop table with the library's own table elements, and like **Base UI** they measure it on React 18 as on React 19.
- **MUI**: the row actions menu opens at its button on a raised surface, and the selection and actions cells take the row's hover and selected tint.
- **Ant Design**: the command palette is a `Modal` and header filters a `Popover`. A row's checkbox carries `labels.selectRow` for screen readers, and a negative number keeps its sign in front in a right-to-left table.
- **Chakra** shows its `EmptyState`. **Radix** uses an `IconButton` and a `Badge` in grouping and sorting, with 44 px chips.
- **Base UI**: a pivot measure keeps its name, aggregation and buttons on one line. **shadcn**: the line that shows where a dragged row lands takes the theme's primary colour in a Tailwind CSS 4 app.
- The command palette fits a 320 px screen in Ant Design, Base UI and Unstyled.
- Sort numbers, aggregation chips and filter chips keep their spacing on the right side in right-to-left tables.
- **Base UI and Radix**: a cell's select editor closes when you leave it without choosing.
- **MUI and Mantine**: a cell that refuses a tick says why beside the box, and MUI's multi-select editor shows its validation message.
- **Ant Design**: a boolean cell opened from the keyboard has the focus, so Space ticks it.
- A blocked row action states its reason as text in the row menu of every kit, on touch screens too. In Base UI, Chakra, Radix, MUI and Mantine a blocked button, in a row or on the selection bar, shows its reason on hover, and a screen reader reads it.
- **Radix, Base UI and MUI**: an action with `color: "red"`, `"danger"` or `"error"` is drawn as a destructive one, in a row, in its menu and on the selection bar.
- **Saved views**: one Escape closes one layer. It ends a rename, or clears the name typed for a new view, and the menu, dialog or drawer around the field closes on the next one.
- The button that removes a filter chip, takes a column or an aggregation out of the grouping or deletes a saved view has a target of at least 24 px, and 44 px on a phone, and a long filter value wraps inside its chip. In Unstyled and shadcn your own classes still set such a button's size and margin on a desktop.
- **Ant Design** 6.0 to 6.3: a filter chip's close icon has the same sizes, and Tab reaches it and Enter or Space removes the filter.
- Tree and column group toggles draw the same chevron as detail and group toggles. All four point the way the table reads, and turn at once for a reader who asked for less motion.
- In Unstyled and shadcn, an Escape that drops a word being composed leaves a header's filter open.
- **Radix**: stepping through the find matches leaves the focus on the match.
- **Ant Design**: an open find bar, and a cell whose value was refused, leave the focus where you moved it.
- **Ant Design**: a windowed table whose first rows do not fill its box loads more until they do.
- **Ant Design**: a table with `virtualize()` works on React 18.
- **Ant Design**: with `virtualize()`, the last group can be scrolled to, on a desktop, in a `maxHeight` box and on a phone, a tree's phone cards are windowed too, and find brings a match in any group into view.
- **Ant Design**: Enter, paste, fill and find act on the row you see in a table with groups, extra rows or pinned rows, `summaryRow` totals leave pinned totals out, and phone cards draw your `extraRows`.
- The chevrons that open a tree's branch, fold a group and fold a column group have a press area of at least 24 px in Mantine, Radix, Unstyled and shadcn. The buttons keep their size, and your own classes and styles on them.
- On a phone, a group's checkbox, its **Show more** button and the row move menu's button are 44 px targets in every kit, and so are Unstyled's group toggle and cell editors. A value that opens an editor is 44 px tall on a card. A long group name wraps inside its card, and its count stays on one line.
- The totals card of a phone lists its columns as the rows' cards do, the label beside its value, in every kit, and a long total wraps.
- **MUI**: in a right-to-left table, the space beside a phone card's checkbox and expand button is on their inner side, also without MUI's own right-to-left plugin.
- **Ant Design**: with two tables on a page, a press on one table's header filter button closes the filter open in the other.
- A column dragged to a new width has it in its cells too: it can be made narrower than declared, and in **MUI, Chakra, Radix and Base UI** its neighbours keep their own.
- **Ant Design, Chakra, Radix and Base UI**: the selection bar shows how many rows are selected beside "All 5 on this page selected", rows of other pages included.
- **Ant Design**: a pinned row stays in place beside merged cells, and right below the header in a table with `maxHeight` or with columns wider than its box.
- **Ant Design**: a phone card shows a long title whole instead of cutting it to one line.
- **MUI, Chakra, Radix and Base UI**: a screen reader counts a group's card among the cards of the list.
- **Mantine and Chakra**: the row move menu closes once the row has moved, and pressing outside Chakra's question keeps the row where it is.
- **Ant Design, Base UI, Chakra and Radix**: a bulk action's `icon` can be a character as well as an element.
- **Ant Design, Chakra and Radix**: the assistant's Undo button shows its icon.
- The assistant's examples menu marks the entry the arrow keys are on in **Base UI**, and follows the dark part of the page it opens from in **Chakra**.
- What a row's action or move opens keeps the focus: a dialog or a field of your own holds it while the menu closes, and the menu's button takes it back only when nothing else has it.
