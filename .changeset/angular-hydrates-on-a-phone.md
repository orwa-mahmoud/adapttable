---
"@adapttable/angular": patch
---

A server-rendered table hydrates on a phone without "Trying to claim a node, which was claimed already": it starts from the desktop table the server drew, then turns into cards. `injectMediaQuery`, `injectIsMobile` and `injectPrefersReducedMotion` answer `false` during a component's hydrating draw, as they do on the server.
