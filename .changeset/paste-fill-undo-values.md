---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

A paste or fill runs `validate` and `validateRow`: refused cells are left out, reported to `onValidationFail`, and not counted in the announcement. Undo returns the stored value in a column with a `sortValue`, and in one whose `editValue` shows the field as it is.
