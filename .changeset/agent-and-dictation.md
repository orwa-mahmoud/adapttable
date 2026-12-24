---
"@adapttable/ai": patch
---

- A table with `tableAgent()` is about 4.9 KiB smaller (gzip): 40.0 to 35.1 KiB in React and 35.0 in Vue.
- The assistant sets a filter of your own type with the values that type stores.
- When a browser grants the microphone but cannot record it, dictation reports an error instead of a refusal, and the microphone is released.
- The assistant finds an operator, a column or a choice by name in a browser set to Turkish.
- Dictation restarted right after it was stopped keeps listening, and Stop and a removed table both release the microphone.
- Stop pressed while the browser asks for the microphone is kept: nothing is recorded once the reader allows it.
- In Vue, an assistant that makes several changes in one answer, such as a filter and then a sort, makes all of them. Before, only the first took effect.
- In Vue, an assistant that edits or deletes several rows in one step saves every one of them, and a capability of your own can make several changes in a row.
- When the backend refuses a request or cannot be reached, the assistant says so in plain words, in every language, instead of showing a line such as `agent HTTP 400`. `assistant.errorCode` is then `request-failed`, `assistant.error` still holds the message, and the console holds the full error. A message your own transport or backend writes is shown as it is.
