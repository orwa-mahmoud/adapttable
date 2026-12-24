---
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/unstyled": patch
---

`batchEditing(onBatchEdit, options)` takes `EditingOptions<TRow>`, as `editing` and `rowEditing` do: `validateRow`, the edit observers and the rest take effect in batch mode, and the compiler names a misspelled option.

- In React, a row saved as one or in a batch is marked unsaved until your handler has saved it, and is one step for undo beside `editing()`.
- A row or a batch is no longer asked about its own save: a live value that says what the reader typed, also in another spelling such as 1,300 and 1300, is no conflict.
- A row form or a batch closes when its save succeeds, also when the handler or the columns are written inline and the table renders while the save runs.
- When a batch save fails after the app has taken some of the rows, a retry sends each row as it reads now.
- A row deleted through `applyRowPatches` no longer counts as unsaved or failed.
- With `dirtyIndicators()`, a cell loses its changed mark once your handler has saved it, also when its row was given another id while it was saving.
