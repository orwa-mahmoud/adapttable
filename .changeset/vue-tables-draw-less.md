---
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

A Vue table does less work each time it draws.

- Naive UI, Nuxt UI and Quasar draw a body cell as the kit's own cell component, without a wrapper: a page of 200 rows by 10 columns takes about a third less time.
- Features written inline in a template, `:features="[editing(save)]"`, no longer draw every row again each time the host component renders.
- A column's cell attributes are built once for all its rows, a windowed table redraws only the rows a scroll brings in, and a desktop table no longer builds its cards. `@adapttable/vue/adapter` gains `tableCellProps` for kits that draw their own cells.
- Ark UI and Vuestic UI mount a row's action menu when it is first used, and Reka UI, shadcn-vue, Ark UI and Headless UI mount a row's move confirmation when a move first asks for one.
- A table in Ant Design Vue, Vuestic UI or BootstrapVue Next is 3.2 to 3.8 KiB gzip smaller and emits no language files: these kits read no locale from their UI library. Pass `locale` and `labels` to `DataTable` as before.
