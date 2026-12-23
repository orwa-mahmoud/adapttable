---
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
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
