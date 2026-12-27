# @adapttable/ai-vue

An AI assistant for a Vue data table. `tableAgent` gives an agent the actions your table
allows, `useTableAssistant` holds the conversation, and `useSpeechInput` adds dictation. A
write can wait for a person's approval.

**[Live demo](https://adapttable.orwamahmoud.com/vue/demo/element-plus/ai/)** · **[Guide](https://adapttable.orwamahmoud.com/vue/assistant/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: vue/element-plus ai -->

**AI**: ask the assistant for a view, then approve a change

[![Element Plus data table: the assistant changes the view, proposes an edit, and applies it once it is approved](https://adapttable-media.orwamahmoud.com/vue/element-plus/ai-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/element-plus/ai/)

<!-- /clips -->

```bash
pnpm add @adapttable/ai-vue @adapttable/vue-unstyled vue@^3.5.0
```

With npm, write `npm install` in place of `pnpm add`. Any Vue kit takes the place of
`@adapttable/vue-unstyled`, and no model SDK is needed.

## A table agent

```ts
import { shallowRef } from "vue";
import { tableAgent, type AgentSession } from "@adapttable/ai-vue";

const session = shallowRef<AgentSession>();
const agent = tableAgent({
  tableId: "people",
  approval: "writes",
  bridge: {
    attach: (value) => {
      session.value = value;
    },
  },
});
// Pass agent in the DataTable features array.
```

Use a getter or ref when configuration can change. Getters use Vue computed
semantics: read the changing refs or reactive props inside the getter. Replacing
a plain, nonreactive variable does not invalidate that snapshot. Async admission waits for
Vue to deliver pending props before checking the current policy and table.
Controlled selection and column layout writes settle against the state the
host actually supplied. A callback alone does not prove acceptance: rejected
or normalized controlled updates are reported through the neutral execution
result. Delayed persistence is separate from Vue model acceptance.

## A conversation

```ts
import { useTableAssistant } from "@adapttable/ai-vue";

const assistant = useTableAssistant(() => ({
  session: session.value,
  transport: myTransport,
}));
```

The returned state has readonly refs and stable actions such as `send`, `stop`,
`answer`, `resume`, `undoTurn`, and `revokeAlwaysAllow`. Its computed `view` is
the plain presentation contract accepted by a kit's `TableAssistant`.
`open` and `onOpenChange` support controlled presentation; omit `open` to keep
it inside the composable.

A panel beside the table needs the session alone: approvals, progress, context
and standing permissions come from the table behind it, and the panel asks the
reader itself, in the widget, table or modal review the agent requested.

```vue
<script setup lang="ts">
import { TableAssistant } from "@adapttable/vue-unstyled/assistant";
</script>

<template>
  <TableAssistant
    :assistant="assistant.view.value"
    :open="assistant.open.value"
    @open-change="assistant.setOpen"
  />
</template>
```

A panel inside the table reads them from feature state. The composable's
`approval`, `progress`, `contextInputs` and `alwaysAllow` options replace any of
them, and the panel's own `approval` prop does too.

Use `TableAssistant` and `AgentApproval`, or the `tableAssistant()` and
`agentApproval()` table features, from `@adapttable/vue-unstyled/assistant` for
native controls. A different Vue kit fills the same required slots from
`@adapttable/vue/adapter` with its own controls.

## Optional speech

```ts
import { useSpeechInput } from "@adapttable/ai-vue";

const speech = useSpeechInput(() => ({
  voice: { languages: ["en-US", "fr-FR"] },
  setDraft: assistant.setDraft,
}));
// Pass speech.view.value to the kit's speech prop.
```

Omitting `voice` creates no recognizer. Dictation begins only after `start()`;
browser recognition updates the draft and never sends it. Backend recording
uses the optional `onClip` callback, which the host can connect to
`assistant.sendClip`. Unsupported browsers omit the microphone control.

All composables require component setup or an active effect scope. SSR does
not connect transports, register browser tools, access language storage, or
start microphones. KeepAlive deactivation releases resources; activation
reconnects with current inputs. Unmounting or stopping an effect scope disposes
the stores and ignores late work. Switching sessions or transport keys
invalidates queued actions and ends the old connection.

## Documentation

[Assistant and approvals](https://adapttable.orwamahmoud.com/vue/assistant/) · [Agent integrations](https://adapttable.orwamahmoud.com/ai-integrations/) · [Connect a backend](https://adapttable.orwamahmoud.com/ai-http/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
