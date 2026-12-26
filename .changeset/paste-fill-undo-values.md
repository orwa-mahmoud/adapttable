---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

Paste, fill and undo commit the value typing would. A `number` or `boolean` column without a `parseValue` receives numbers and booleans instead of text, and pasted text such a column cannot hold leaves the cell unchanged. Undo restores the original type for a column with an `editValue` or a `sortValue`. A paste or fill now runs `validate` and `validateRow`: refused cells are left out, reported to `onValidationFail`, and not counted in the announcement.
