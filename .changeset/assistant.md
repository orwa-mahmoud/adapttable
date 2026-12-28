---
"@adapttable/ai": patch
"@adapttable/ai-angular": patch
"@adapttable/ai-react": patch
"@adapttable/ai-vue": patch
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

The assistant:

- A panel beside the table shows the write that waits for the reader with the
  session alone, as in the README. Undo, progress and "always allow" work there
  too.
- A streamed reply carries `sessionId`, `pin` and `continueWithResults`, so a
  turn that asks for its results gets them.
- The agent offers a cell edit only where the table can make it: with
  `editing()` alone, set `commit: "immediate"`, or compose `batchEditing()`.
- Answering an approval, stopping or undoing a turn, or taking a permission back
  keeps the keyboard in the panel.
- Setting the filters replaces the ones in force, so the agent can drop one and
  an undo takes back the one it added.
