# @adapttable/ai

[![AdaptTable's assistant at work: it filters people to two teams, groups them, switches the salary from average to minimum, hides a column and shows it again, then pins Salary](https://adapttable.orwamahmoud.com/media/ai/assistant.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)

Let an assistant work your table. It filters, sorts, groups, exports and edits through the
features the table already has, within the permissions you set, and a write can wait for a
person's approval. Bring any model: no model SDK is bundled.

**[Try the playground](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)** · **[Guide](https://adapttable.orwamahmoud.com/ai-integrations/)** · **[API](https://adapttable.orwamahmoud.com/ai/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

```bash
npm install @adapttable/ai
```

With pnpm, write `pnpm add` in place of `npm install`. In an app, add the package of your
framework too: [`@adapttable/ai-react`](https://www.npmjs.com/package/@adapttable/ai-react), [`@adapttable/ai-angular`](https://www.npmjs.com/package/@adapttable/ai-angular) or [`@adapttable/ai-vue`](https://www.npmjs.com/package/@adapttable/ai-vue).

## A table with an assistant

This is React with the Mantine kit. `/api/agent` is your backend, which calls the model:
[connect a backend](https://adapttable.orwamahmoud.com/ai-http/).

```tsx
import { useState } from "react";
import type { AgentSession } from "@adapttable/ai";
import { assistantHttpTransport } from "@adapttable/ai/http";
import { tableAgent, useTableAssistant } from "@adapttable/ai-react";
import { DataTable } from "@adapttable/mantine";
import { TableAssistant } from "@adapttable/mantine/assistant";

const transport = assistantHttpTransport({ endpoint: "/api/agent" });

function Orders({ orders }: { orders: Order[] }) {
  const [session, setSession] = useState<AgentSession | null>(null);
  const assistant = useTableAssistant({
    session: session ?? undefined,
    transport,
  });

  return (
    <>
      <DataTable
        data={orders}
        columns={columns}
        rowKey={(order) => order.id}
        features={[
          tableAgent({ tableId: "orders", bridge: { attach: setSession } }),
        ]}
      />
      <TableAssistant
        assistant={assistant}
        open={assistant.open}
        onOpenChange={assistant.setOpen}
      />
    </>
  );
}
```

`approval` defaults to `"writes"`, so a change to your data waits for a yes. `commit`
defaults to `"stage"`, so an edit is staged before it is saved.

## Why it is safe to connect

- **It offers only what the table can do.** The catalog lists the enabled features, the permissions, the source and your callbacks. A table with filters and pages does not advertise editing.
- **Your code does the writing.** The agent calls the same callbacks a person's click calls.
- **Every command is checked.** A command carries the revision of the view it was made for, and the same command never runs twice.
- **No extra model calls.** Running a command needs none, and `catalog` and `describe` are there when an agent wants to look something up.

## See it work

Ask the live table — the assistant runs the same capabilities the page
already wired.

<!-- clips: react/mantine ai -->

**AI**: ask the assistant for a view, then approve a change

[![Mantine data table: the assistant changes the view, proposes an edit, and applies it once it is approved](https://adapttable-media.orwamahmoud.com/react/mantine/ai-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)

<!-- /clips -->

**Filter, sort, and page size** — active people, salary high first, then 10 rows a page

![filter-sort](https://adapttable.orwamahmoud.com/media/ai/parts/filter-sort.gif)

**Group and aggregate** — group by team, average then min salary, then only active

![group-average](https://adapttable.orwamahmoud.com/media/ai/parts/group-average.gif)

**Date range** — only rows that started between 2020 and 2022

![date-range](https://adapttable.orwamahmoud.com/media/ai/parts/date-range.gif)

**Column management** — hide Person, show it again, Status first, then pin it

![column-management](https://adapttable.orwamahmoud.com/media/ai/parts/column-management.gif)

## Integration levels

1. **Custom bridge** — map any agent action onto
   `session.execute(key, args, expectedRevision, idempotencyKey)`. Bind the
   revision to the view the agent received, not a fresh revision read when its
   command arrives. Keep the same identity when retrying the same action.
2. **`AgentEnvelope`** — carry the versioned envelope on your transport,
   then `parseEnvelope` / `executeEnvelope`.
3. **JSON / OpenAI / MCP helpers** — from your own runtime. LangChain may
   consume JSON tools. It is not an AdaptTable dependency.

Execution never requires another model call. Returning `ExecuteResult` to
a model is an application choice. No prescribed chat-response wrapper or
assistant widget is required.

`buildAgentContext` on `/context` offers compact and full context profiles.
Provide the enabled input guidance up front for ordinary actions; load further
descriptions only when needed. The same executor serves the ready assistant
and an existing agent or custom interface.

```ts
import { toJsonTools, executeEnvelope } from "@adapttable/ai/json";
import { toOpenAITools } from "@adapttable/ai/openai";
import { toMcpTools, toMcpResources, mcpListChanged } from "@adapttable/ai/mcp";
```

- `@adapttable/ai/agent` — the table agent controller a framework binding drives
- `@adapttable/ai/json` — plain JSON function tools + `AgentEnvelope`
- `@adapttable/ai/openai` — strict function tools with OpenAI-safe names (`view_setPage`); `{ deferred: true }` is the portable trio
- `@adapttable/ai/mcp` — tools in catalog order with derived annotations, per-key guide resources, list-changed
- `@adapttable/ai/mcp-apps` — the table as a view an MCP host embeds
- `@adapttable/ai/http` — optional endpoint client and `agentSystemPrompt`; [connect a backend](https://adapttable.orwamahmoud.com/ai-http/)
- `@adapttable/ai/context` — the permitted context contract, and bounded column sampling
- `@adapttable/ai/assistant` — the conversation lifecycle, with no framework
- `@adapttable/ai/voice` — dictation, in the browser or through a backend
- `@adapttable/ai/webmcp` — the table as browser tools for an agent in the page
- `@adapttable/ai/ag-ui` — the table as an AG-UI run's frontend tools
- `@adapttable/ai/ai-sdk` — the table as AI SDK client tools

`tableAgent` and `useTableAssistant` are `@adapttable/ai-react`. Everything
above is React-free.

The catalog lists only enabled features, permissions, source support and
host callbacks. A filtering + pagination table does not advertise
editing, grouping or pivoting.

## Documentation

[Agent integrations](https://adapttable.orwamahmoud.com/ai-integrations/) · [Connect a backend](https://adapttable.orwamahmoud.com/ai-http/) · [Voice](https://adapttable.orwamahmoud.com/react/ai-voice/) · [Capability contract](https://adapttable.orwamahmoud.com/react/agent-capabilities/) · [API](https://adapttable.orwamahmoud.com/ai/)

`@adapttable/core`, the kits and `@adapttable/server` do not import this package, and its root entry
is React-free, so a backend worker can use it.

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
