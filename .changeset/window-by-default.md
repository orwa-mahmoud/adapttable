---
"@adapttable/core": minor
"@adapttable/react": minor
"@adapttable/vue": minor
"@adapttable/angular": minor
---

A long infinite table windows on its own above a measured row count when it holds the full filtered set and is neither grouped nor a tree: Vue desktops from 1,000 rows. The count follows the layout the table paints; a cards view stays direct at any width, since no phone layout windows by default, and a host view that replaces the body stays direct. React stays direct unless the host composes `virtualize()`. Vue phones and Angular stay direct. A paged table, and a source that already owns its page, stay direct. `virtualize()` and `virtualize(false)` still decide. The browser's Find does not see rows that are not mounted; the table's own find searches the data.
