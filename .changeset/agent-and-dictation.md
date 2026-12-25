---
"@adapttable/ai": patch
"@adapttable/core": patch
"@adapttable/i18n": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

- The code of a table with `tableAgent()` is smaller: 42.2 to 35.5 KiB gzip in React and 39.9 to 35.4 in Vue.
- The assistant sets a filter of your own type with the values that type stores.
- When a browser grants the microphone but cannot record it, dictation reports an error instead of a refusal, and the microphone is released.
- The assistant finds an operator, a column or a choice by name in a browser set to Turkish.
- Dictation restarted right after it was stopped keeps listening, and Stop and a removed table both release the microphone.
- Stop pressed while the browser asks for the microphone is kept: nothing is recorded once the reader allows it.
- In Vue, the assistant makes every change of an answer, such as a filter and then a sort, and saves every row it edits or deletes in one step. A capability of your own can make several changes in a row.
- When a request is refused or cannot reach the backend, the assistant says it could not answer and what to try, in all 20 languages. `assistant.errorCode` is `request-failed`, `assistant.error` holds the message, and the console the full error. A message written by your own transport or backend is shown as it is.
- When an undo is refused, the assistant says so in plain words, in all 20 languages. `assistant.errorCode` is then `undo-failed`.
- When a connection breaks or Stop is pressed after the assistant changed the table, the panel shows what it did, with Undo.
- The assistant reads the nested columns of a server table, and a cell its column leaves empty as empty.
- In Vue and Angular, the assistant selects the rows it names, and runs a bulk action on your own ids, in a table with `selection({ getId })`.
- In React and Angular, the assistant's receipt shows the change of a cell it filled in or cleared, as it does in Vue.
