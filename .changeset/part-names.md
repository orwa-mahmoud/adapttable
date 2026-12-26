---
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/radix": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
---

The sort, page size, page, load more, clear and filters controls carry the same `data-adapttable-part` names in every kit, so one selector finds a control whichever kit draws it. Ant Design's own `Table` and `Badge` draw its sort button and its filter count, which carry no name. The saved-views menu of every Angular kit carries the public names too: `views-button`, `views-panel`, `views-row`, `views-item`, `views-delete`, `views-divider`, `views-error`, `views-save-row`, `views-input` and `views-save`.

- The Clear and Done buttons of the filters popover and drawer are `filters-clear` and `filters-done` in every Angular kit.
- The button that retries a failed load is `retry-button` in every React and Angular kit.
- Base UI's loading table is `loading-table`, as in every kit.
- A group's total in an Ant Design table is `group-aggregate` with its column's key in `data-column`, as in every kit.
