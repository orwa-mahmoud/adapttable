---
"@adapttable/ai": patch
---

A streamed reply carries `sessionId`, `pin` and `continueWithResults` in its
`done` event, as a JSON reply does, so a turn that asks for its results gets
them.
