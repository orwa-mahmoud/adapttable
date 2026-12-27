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

Keyboard and focus:

- The focus stays where the reader works: in the pager on the last and first page, on a pinned row, on what "Show more" reveals, and beside Undo, Redo, Print, Export, "Clear all", "Load more", saved views and filter conditions once they are done.
- A cell, an editor or a button keeps the focus, and a half-typed value stays unsaved, while live data or a new column order moves its row. When the row is gone, the row in its place takes the focus, also from an open menu or question of that row.
- Find and the command palette give the focus back to the cell or the panel button they were opened from.
- A toolbar panel closes when the keyboard opens another.
- Answering an approval in the assistant panel, undoing what it did, or taking a permission back moves the focus on to the message box.
- The shortcut of the command palette belongs to the tables on the page, not to one a route reuse strategy keeps for later.

Panels and groups:

- In a table inside a web component, filters, saved views, menus and the command palette stay open when they are pressed, menus and dialogs keep their keys, and the fullscreen button leaves fullscreen again.
- A group the server only counts shows no checkbox, as none of its rows can be selected yet.
- A menu, panel or dialog that is open closes with its page when a route reuse strategy keeps the page for later.
- The table's own ids in a page a server renders stay the same from request to request, and as the page hydrates.
- The Saved views menu draws its divider once there is a view above it.
