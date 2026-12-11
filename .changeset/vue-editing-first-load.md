---
"@adapttable/vue": patch
---

A Vue table loads the cell-editing model only with the editing feature, and the cell-span and
extra-row assembly only with `cellSpan` and `extraRows`: a plain Vue Unstyled table starts about
4 KiB gzip smaller. Grouped and detail tables now follow the spanning contract: column `colSpan` /
`rowSpan` apply only when `cellSpan` is composed, as in every other layout.
