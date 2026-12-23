---
"@adapttable/angular": minor
"@adapttable/angular-aria": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ant-design-vue": patch
"@adapttable/antd": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/chakra": patch
"@adapttable/core": minor
"@adapttable/ng-bootstrap": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/react": minor
"@adapttable/shadcn": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/unstyled": patch
"@adapttable/vue": minor
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/base-ui": patch
---

A right-click menu opens at the pointer and stays inside the window, at every scroll position and in right-to-left tables. It takes focus when it opens, walks with the arrow keys and closes on Escape in every kit, and Chakra UI draws it with its own `Menu`. In Angular its entries act on the row as it is now, and the menu closes when that row is gone.

For a kit of your own: `placeMenuAtPoint`, on each binding's `./adapter` entry and `@adapttable/core/binding`, does the placing, and `useMenuKeyboard`, on `@adapttable/react/adapter`, gives that keyboard to a menu drawn in a plain element.

- Base UI draws the right-click menu, the row menu and the move menu with its own `Menu`.
- In React, a right-click menu that stays open while its row changes hands your entry the row as it reads now, and closes when the row is gone.
- In React, a right-click menu opens on a tree's child rows and on tables that select by an id of their own, and hands your entry the row that was pressed.
- In React, a header's right-click menu pins and unpins its column.
- In React, a right-click, or a press and hold, on a phone card opens that row's menu.
