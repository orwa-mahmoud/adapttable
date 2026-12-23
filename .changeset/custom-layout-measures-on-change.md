---
"@adapttable/react": patch
---

A custom view layout counts its items per line when the rows, the mode, the container's size or an item's size change, not after every render. Selecting an item, moving focus or changing the active row no longer reads up to 64 item rectangles.
