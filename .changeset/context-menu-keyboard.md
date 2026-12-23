---
"@adapttable/react": minor
"@adapttable/antd": patch
"@adapttable/chakra": patch
"@adapttable/unstyled": patch
"@adapttable/shadcn": patch
"@adapttable/ant-design-vue": patch
"@adapttable/ngx-bootstrap": patch
---

The right-click menu takes focus when it opens, walks with the arrow keys and closes on Escape in every kit. Chakra UI draws it with its own `Menu`.

Kit authors: `useMenuKeyboard`, on `@adapttable/react/adapter`, gives that keyboard to a menu drawn in a plain element.
