---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/mui": patch
---

- React: a list with `virtualize()` holds its first screenful of rows, cards or groups in the page a server sends.
- Ctrl+K pressed in a dialog or panel elsewhere on the page stays there, and opens no table's command palette behind it.
- MUI: a table without a `ThemeProvider` above it no longer reports a missing theme in the console.
