---
"@adapttable/core": minor
"@adapttable/react": minor
"@adapttable/vue": minor
"@adapttable/angular": minor
"@adapttable/unstyled": minor
"@adapttable/mui": minor
"@adapttable/antd": minor
"@adapttable/chakra": minor
"@adapttable/mantine": minor
"@adapttable/radix": minor
"@adapttable/base-ui": minor
"@adapttable/shadcn": minor
"@adapttable/vue-unstyled": minor
"@adapttable/ant-design-vue": minor
"@adapttable/element-plus": minor
"@adapttable/naive-ui": minor
"@adapttable/nuxt-ui": minor
"@adapttable/quasar": minor
"@adapttable/reka-ui": minor
"@adapttable/shadcn-vue": minor
"@adapttable/vue-headless-ui": minor
"@adapttable/vuetify": minor
"@adapttable/angular-unstyled": minor
"@adapttable/angular-material": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-aria": minor
---

`filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.
