---
"@adapttable/vue": patch
"@adapttable/element-plus": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

`classNames.filterHeaderInput` reaches the header filter's native search input in Element Plus, Vuestic UI and Vuetify, as it does in the other Vue kits. The wrapper keeps the class too. `@adapttable/vue/adapter` gains `useElementClass`, which keeps a class on a native element a UI library draws inside its own wrapper.
