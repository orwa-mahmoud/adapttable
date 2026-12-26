---
"@adapttable/ai-angular": patch
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ng-zorro": patch
---

- A server-rendered table hydrates on a phone: it starts from the desktop table the server drew, then turns into cards. `injectMediaQuery`, `injectIsMobile` and `injectPrefersReducedMotion` answer `false` during a component's hydrating draw, as they do on the server.
- An NG-ZORRO loading skeleton drawn by the server hydrates with its table head in place.
- A row's actions menu opened before the page hydrates shows its actions, in Unstyled and Angular Aria.
- A floating assistant that is open in the server's page keeps the server's markup on a phone, then becomes a sheet.
- A page rendered on a server opens no assistant connection and attaches no table agent: both begin in the browser.
- A table whose address names a page past the end renders on a server too.
- In the native kit, the Filters popover, the column menu and the saved views menu open and follow their button where `ResizeObserver` does not exist.
