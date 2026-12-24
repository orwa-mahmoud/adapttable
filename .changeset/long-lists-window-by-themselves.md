---
"@adapttable/angular": minor
"@adapttable/antd": patch
"@adapttable/core": minor
"@adapttable/ng-zorro": patch
"@adapttable/react": minor
"@adapttable/vue": patch
"@adapttable/vuetify": patch
---

A long plain list draws only the rows or cards on screen, with no feature to add: in React from 500 rows on a desktop and 100 on a phone, in Angular from 1,000 and 500. At 1,000 rows on a processor slowed four times, first rows come 2.6 to 4.8 times sooner in React and 3.5 to 8 times sooner in Angular. Paged tables, grouped rows, trees and rows a server sends draw as they did, and Ant Design windows with `virtualize()`. The browser's own Find sees only the rows on screen; `virtualize(false)` draws every row.

- The code that windows, about 14 KiB gzip in React and 17 KiB in Angular, stays out of a plain table's first load in every bundler and loads when a list needs it. Angular's window injectors have an entry of their own, `@adapttable/angular/window`, and `@adapttable/angular` exports them as before.
- A long Vue table draws its first screenful while that code loads, keeps the reader's place and focus when the window takes over, and still prints every row. A windowed Vuetify table in a height-limited box stops when the wheel does.
- Scrolling a windowed Angular table takes 7.7 ms of script instead of 9.8 for a step over 1,000 rows of 10 columns, at 4× CPU slowdown.
- In React, a windowed list that empties and fills again goes on following its scroll box, and windowed columns start behind a loading view.
- A windowed table in a closed tab or another hidden place draws one screenful instead of every row, in React, Vue and Angular, and an Angular app with a windowed table on the page closes without an error.
- In React and Angular, Tab enters a windowed custom layout wherever it is scrolled.
- In React and Angular, an infinite list inside `maxHeight` loads a page as its own box is scrolled near the end, and a page too short for the box brings the next.
- An infinite tree stops loading by itself when a page only adds rows under a closed one, and **Load more** asks for the next.
- In React, the rows of a tree windowed by `virtualize()` keep their number as it is scrolled, so Enter, paste, fill, find and a drag act on the row you see. In React, Vue and Angular a screen reader hears each row's place among all of them, and in React and Angular a drag in such a tree lands where you drop it.
- In React and Angular, a windowed grouped table keeps each row's measured height with that row, so rows of different heights stay where they are as it scrolls. React measures the group rows too.
- In React, a pinned total below the rows is a place of its own for the arrow keys, and in Angular pinned totals are not part of the grid.
- **Ant Design**: printing a table with `virtualize()` prints every loaded row, grouped, as a tree or flat, also from `window.print()` in a script.
- A layout of your own from `views()` prints every loaded row beside `virtualize()`, in React, Vue and Angular: while the page is printed, `view.virtual.lines` holds every line.
