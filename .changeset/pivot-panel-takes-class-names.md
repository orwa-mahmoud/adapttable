---
"@adapttable/shadcn": minor
"@adapttable/unstyled": minor
"@adapttable/@adapttable/react": patch
"@adapttable/@adapttable/antd": patch
"@adapttable/@adapttable/base-ui": patch
"@adapttable/@adapttable/chakra": patch
"@adapttable/@adapttable/mantine": patch
"@adapttable/@adapttable/mui": patch
"@adapttable/@adapttable/radix": patch
---

The pivot panel is styled. `PivotPanel` takes `classNames` with the keys `pivotPanel`, `pivotZone`, `pivotZoneLabel`, `pivotField`, `pivotButton` and `pivotSelect`, and shadcn's comes with its own look. The new `viewsBadge` key styles the "read-only" and "default" marks of the saved views panel, and that panel applies the `className` it is given.

- In React, the pivot panel names its aggregations through the table's labels: "Average" instead of "avg".
