---
"@adapttable/angular": patch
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

The controls of an Angular table say more to a screen reader. A group's toggle and its checkbox name their group ("Collapse group: Asia", "Select all: Asia"), the density button says the density in use ("Density: Compact"), and the eye and pin of the Columns menu state each column once.

- Each field of a row form names its column ("Edit cell: Price"), and the phone's sort direction button shows the words it is named by.
- A native select opens on the value in use: the phone's sort choice of a table that starts sorted, a pivot measure's aggregation and the Columns menu's total.
- The keyboard stays in the table when the control it pressed is gone: a removed filter or grouping chip, a deleted or renamed view, the selection bar's Clear all, a column action, a row action and the find bar's close.
- A sort by several columns is announced with every column, and so is a column moved or resized with the keys.
- The command palette keeps the highlighted command in view as the arrow keys move, and says when nothing matches.
- Scrolling back to the table jumps when the reader prefers reduced motion.
- In the ng-bootstrap and ngx-bootstrap kits, menus and selects follow a right-to-left table.
- `classNames.rowActionsList` reaches the open row action menu in every kit.
- A stylesheet that styles a shown or pinned column in the Columns menu reads `data-active` in place of `aria-pressed`.
- A panel opened from its button takes the keyboard, wherever the kit draws it, and the row move menu walks with the arrow keys, Home and End. Its confirmation opens on Cancel.
- The Columns, Saved views and Filters buttons announce a dialog, and the panel that opens carries the same name.
- The selection bar says how many rows are selected when the count changes.
- While the assistant waits for an answer, its field is named "Your answer" and its button "Answer".
- Choosing another value in a filter scrolls back to the table, as adding or removing one does.
- The context menu's arrow keys walk past a blocked entry in Unstyled, Material, Spartan and Taiga UI, and Home and End reach its ends in every kit.
- The Saved views menu says "Saved views could not be updated", in all 20 languages, when a view could not be saved or deleted; `labels.savedViewsError` changes the words. `adapt-saved-views-panel` shows the same line when its `error` is bound to that of `injectSavedViews`.
- The filters drawer keeps the focus in the field being typed in Unstyled, Angular Aria and Taiga UI.
- The row move menu closes after a move and on Escape, and a press outside cancels its question.
- Focus returns to the button after Done in the filters card, an applied view and a header filter. It stays near a removed filter condition, a pivot field, the batch bar and a row's editors when they go away, and follows a pivot field as it moves.
- Escape while an input method composes a word closes neither the assistant nor the command palette.
- A checklist or a menu opened in a header or a cell is no longer cut off or covered in Unstyled, Angular Aria and ng-bootstrap.
