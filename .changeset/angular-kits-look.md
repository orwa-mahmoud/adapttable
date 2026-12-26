---
"@adapttable/angular": minor
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
---

Angular tables use more of their library's own components, and phone cards read at a glance.

- **Cards** open with a title line that holds the selection checkbox, the tree and detail toggles and the row's title (its first column with `mobileLabel: ""`), list one field to a line with the label beside its value, and end with the row actions. Material, Bootstrap, NG-ZORRO and Spartan draw the card with their own card component. Toggles, editors and buttons inside a card are at least 44 px, and compact density brings the fields closer together.
- Progress bars, spinners, error alerts, filter chips, count badges, dividers, loading placeholders and tooltips are the library's own components in Material, Bootstrap, NG-ZORRO, Spartan and Taiga UI. Angular CDK and Angular Aria show the active filters as a line of chips. In every kit a long filter value wraps inside its chip, and the buttons that remove a filter, a grouping level or a saved view are at least 44 px on a phone. In those five libraries, a blocked row action says why in a tooltip and in the row's menu.
- Every column of a sort by several columns shows the arrow of its own direction.
- A footer total follows its column's `align`, and the pivot panel shows each zone in a titled frame with its fields and buttons on one line.
- **Saved views**: one Escape closes one layer. It ends a rename, or clears the name typed for a new view, and the menu or dialog around the field closes on the next one. `AdaptFieldEscape` from `@adapttable/angular/adapter` does the same for a field of your own.
- A checkbox shows the selection the host holds: when `onSelectionChange` leaves `selectedIds` as it was, the checkbox that was clicked goes back.
- NG-ZORRO's column resize line takes the theme's primary colour, its column separators and a header filter's list of choices follow dark mode, and a selected range over a pinned cell keeps the theme's surface. A Taiga UI table paints its background inside its own box.
- The chevrons that open a tree branch or a column group have a press area of at least 24 px in every kit, and your own classes still set the button's size and margin. On a phone, a group's checkbox and the row move menu's button are 44 px targets, and a long group name wraps inside its card.
- **Taiga UI**: the right-click menu and an export's progress stand above the assistant's window.
- **Taiga UI**: the table and its cards use Taiga's own body fonts, 16 px with 14 px card labels. `--tui-typography-family-text` on the table's root sets another family.
- For a kit of your own: a phone card's `controls`, `footer` and `detail` are `null` when the row has nothing for them, so a card can leave out their boxes.
- **Angular Aria**: Enter and Space run the row action the arrow keys are on.

The library's tooltip on a blocked row action comes with `rowActions()`, and the refresh bar of Material, Spartan and Taiga UI loads at the first refresh, so a table without them carries neither.

With the new cards and the long-list window, a plain table's first load is 0.6 to 2.2 KiB gzip larger, one with text filters 4.2 to 5.5 KiB, and one with `standardFeatures()` 10.9 to 13.0 KiB.
