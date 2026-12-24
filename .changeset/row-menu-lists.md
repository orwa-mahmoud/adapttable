---
"@adapttable/angular": minor
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-unstyled": minor
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/core": minor
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/ng-zorro": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/react": minor
"@adapttable/reka-ui": patch
"@adapttable/shadcn": minor
"@adapttable/shadcn-vue": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/unstyled": minor
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": minor
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

A row's 3-dot menu opens as one column of named actions beside its button, without stretching the row, and closes on a press outside. In the unstyled kits the new `rowActionsList` class styles that list. For a kit of your own, `floatMenu` on each binding's `./adapter` entry puts the open list of a native `<details>` menu beside its button and closes it on a press outside.

In every Vue kit:

- The menu shows each action's icon beside its label.
- A row or bulk action whose `color` is `"red"`, `"danger"` or `"error"` is drawn in the library's danger colour, in the row and in the menu.
- A bulk action's icon shows in Reka UI, Ark UI and Headless UI too.
- Vuetify's menu says why an action is blocked, under its label.
- `classNames.rowActionsList` styles the open list. The `row-actions-list` part is on that list too, except in Naive UI, Quasar and Vuetify, where the list keeps the `row-actions-menu` part and also takes `classNames.rowActionsMenu`.
- Choosing an action hands focus back to the menu's button, in Naive UI, Vuetify and Unstyled too.
