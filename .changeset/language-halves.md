---
"@adapttable/angular": patch
"@adapttable/antd": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/element-plus": patch
"@adapttable/i18n": minor
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/react": minor
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": patch
"@adapttable/vuetify": patch
---

A table that follows its UI library's language no longer downloads the assistant's strings unless it composes the assistant or the approval strip: about 2.3 KB less per language (gzip). With either feature the two halves load side by side and the table changes language once. `@adapttable/i18n/table-labels` serves `loadTableLabels` and `@adapttable/i18n/assistant-labels` serves `loadAssistantLabels`; `loadLabels`, `@adapttable/i18n/catalog` and `@adapttable/i18n/locales/<tag>` stay complete. A kit loads through `useKitLocaleLabels` and `withAssistantLocaleLabels`, new on `@adapttable/react/adapter` and `@adapttable/vue/adapter`.
