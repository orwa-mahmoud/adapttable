---
"@adapttable/core": patch
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/mui": patch
"@adapttable/vue": patch
"@adapttable/ant-design-vue": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/quasar": patch
"@adapttable/reka-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuetify": patch
---

Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
