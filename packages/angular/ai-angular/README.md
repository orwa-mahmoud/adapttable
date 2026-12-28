# @adapttable/ai-angular

An AI assistant for an Angular data table, on signals. `tableAgent` gives an agent the actions
your table allows, `injectTableAssistant` holds the conversation, and `injectSpeechInput` adds
dictation. A write can wait for a person's approval.

**[Live demo](https://adapttable.orwamahmoud.com/angular/demo/material/ai/)** · **[Guide](https://adapttable.orwamahmoud.com/angular/ai-voice/)** · **[Capabilities](https://adapttable.orwamahmoud.com/angular/agent-capabilities/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: angular/material ai -->

**AI**: ask the assistant for a view, then approve a change

[![Angular Material data table: the assistant changes the view, proposes an edit, and applies it once it is approved](https://adapttable-media.orwamahmoud.com/angular/material/ai-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/ai/)

<!-- /clips -->

```bash
pnpm add @adapttable/ai-angular @adapttable/ai @adapttable/angular @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`. No model SDK and no particular UI kit is
needed; the table comes from a kit such as [`@adapttable/angular-material`](https://www.npmjs.com/package/@adapttable/angular-material).

## Observe a table

```ts
import { signal } from "@angular/core";
import { tableAgent } from "@adapttable/ai-angular";
import type { AgentSession } from "@adapttable/ai";

const session = signal<AgentSession | undefined>(undefined);
const features = [
  tableAgent({
    tableId: "staff",
    approval: "writes",
    columns: { name: { writable: true } },
    bridge: { attach: (value) => session.set(value) },
  }),
];
```

Pass `features` to an Angular AdaptTable. The session reads the committed table
and calls the same host callbacks as its controls. To let the assistant edit
cells, add the kit's `editing()` with your save callback; a column stays closed
to it until `columns` says `writable`. Approvals, always-allow
choices, progress and live view inputs are published through feature state and
optional bridge callbacks. A signal of `TableAgentOptions` keeps policy and
callbacks live. Destroying the table closes pending approval and releases
subscriptions and WebMCP registrations.

## Run an assistant

```ts
import { computed } from "@angular/core";
import { injectTableAssistant } from "@adapttable/ai-angular";

// Inside a component or another Angular injection context:
const assistant = injectTableAssistant(
  computed(() => ({
    session: session(),
    transport,
  }))
);

assistant().setDraft("Sort salary highest first");
await assistant().send();
```

Give the state to a kit's panel, inside the table or beside it:

```ts
import type { TableAssistantProps } from "@adapttable/angular";
import { AdaptTableAssistant } from "@adapttable/angular-unstyled/assistant";

// In the component that imports AdaptTableAssistant:
// <adapt-table-assistant [props]="panel()" />
const panel = computed((): TableAssistantProps => ({
  assistant: assistant(),
  open: assistant().open,
  onOpenChange: assistant().setOpen,
}));
```

The session is all the panel needs from the table: a write that waits for the
reader, progress, undo and "always allow" come with it.

`injectTableAssistant` returns a read-only signal. Render its messages, draft,
status, approval, progress, undo offers and resumable work with your own UI or
the Angular kit's assistant. `open`/`onOpenChange` and
`messages`/`onMessagesChange` support controlled state; omitted state is owned
by the controller. Transports use the unchanged neutral HTTP, JSON, OpenAI,
MCP, WebMCP, AG-UI and AI SDK entrypoints.

## Dictation

`injectSpeechInput({ voice: {}, setDraft })` returns a signal of the structural
`SpeechInputHandle` accepted by Angular assistant controls. Browser dictation
only updates the draft. Backend mode delivers one clip through `onClip`.
Signals keep callbacks, locale, languages and mode current; destruction
releases the microphone. Omit `voice` for an unavailable handle.

## Features

- Observe a mounted table and execute its enabled capabilities through
  `tableAgent`, preserving host callbacks, validation and approvals
- Bind assistant messages, drafts, progress, resumable work and controlled
  state to Angular signals with `injectTableAssistant`
- Connect optional browser or backend dictation through `injectSpeechInput`;
  recording updates a draft or delivers a clip to the host
- Reuse the neutral AI package's transports without requiring a provider SDK
  or a particular UI kit; Angular destruction cleans up subscriptions

## Documentation

[Assistant and voice](https://adapttable.orwamahmoud.com/angular/ai-voice/) · [Agent capabilities](https://adapttable.orwamahmoud.com/angular/agent-capabilities/) · [Connect a backend](https://adapttable.orwamahmoud.com/ai-http/) · [Examples](https://github.com/orwa-mahmoud/adapttable/blob/main/examples/README.md)

Requires Angular **20, 21 or 22** (`@angular/core` and `@angular/common`).
Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.
Angular 20 supports that floor; Angular 22 requires Node 22.22.3+, 24.15.0+, or 26+ instead.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
