---
"@adapttable/vue": patch
---

A filter whose choices are loaded keeps them on screen when the app draws its page again with `filters([...])` written in the template. The list no longer empties, and the chosen value keeps its label, while the loader runs again.
