---
"@adapttable/cli": patch
---

`migrate-v6` reads a sort key with a long chain of non-null members (`a!.b!.c`) at once instead of stalling on it.
