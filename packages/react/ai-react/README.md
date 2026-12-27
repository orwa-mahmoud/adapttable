# @adapttable/ai-react

An AI assistant for a React data table. `tableAgent` gives an agent the actions your table
allows, and `useTableAssistant` holds the conversation. Use the panel of your UI kit or
draw your own.

**[Try the playground](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)** · **[Guide](https://adapttable.orwamahmoud.com/ai-integrations/)** · **[API](https://adapttable.orwamahmoud.com/ai/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: react/mantine ai -->

**AI**: ask the assistant for a view, then approve a change

[![Mantine data table: the assistant changes the view, proposes an edit, and applies it once it is approved](https://adapttable-media.orwamahmoud.com/react/mantine/ai-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)

<!-- /clips -->

```bash
npm install @adapttable/ai-react
```

With pnpm, write `pnpm add` in place of `npm install`. The table comes from a kit such as
[`@adapttable/mantine`](https://www.npmjs.com/package/@adapttable/mantine).

## Usage

```tsx
import { useState } from "react";
import { tableAgent, useTableAssistant } from "@adapttable/ai-react";
import type { AgentSession } from "@adapttable/ai";
import { assistantHttpTransport } from "@adapttable/ai/http";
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

`/api/agent` is your backend, which calls the model: [connect a backend](https://adapttable.orwamahmoud.com/ai-http/).
`TableAssistant` is the optional panel of each kit, at `@adapttable/<kit>/assistant`.

`@adapttable/ai` comes with this package. Add it to your own dependencies when you import from
it, as above.

## See it work

Ask the live table: the assistant uses the features the page already has.

**Filter, sort, and page size** — active people, salary high first, then 10 rows a page

![filter-sort](https://adapttable.orwamahmoud.com/media/ai/parts/filter-sort.gif)

**Group and aggregate** — group by team, average then min salary, then only active

![group-average](https://adapttable.orwamahmoud.com/media/ai/parts/group-average.gif)

**Date range** — only rows that started between 2020 and 2022

![date-range](https://adapttable.orwamahmoud.com/media/ai/parts/date-range.gif)

**Column management** — hide Person, show it again, Status first, then pin it

![column-management](https://adapttable.orwamahmoud.com/media/ai/parts/column-management.gif)

## Features

- **Uses the table you have**: the assistant gets the features, columns and callbacks the table already composes, and nothing else.
- **Approval before a write**: with `approval: "writes"`, a change waits for a yes, in a card, in the table or in a dialog.
- **Undo**: a turn that changed the view or the data can be taken back.
- **Voice**: [`useSpeechInput`](https://adapttable.orwamahmoud.com/react/ai-voice/) turns speech into a draft the reader checks before sending.
- **Any model**: your backend calls it. The [HTTP protocol](https://adapttable.orwamahmoud.com/ai-http/) and the MCP, AG-UI, AI SDK and OpenAI tools come from `@adapttable/ai`.
- **A panel in all eight kits**, or your own from the state `useTableAssistant` returns.

## Documentation

[Agent integrations](https://adapttable.orwamahmoud.com/ai-integrations/) · [The headless assistant and the panel](https://adapttable.orwamahmoud.com/react/agent-capabilities/) · [Voice](https://adapttable.orwamahmoud.com/react/ai-voice/) · [API](https://adapttable.orwamahmoud.com/ai/)

Requires React and React DOM **18 or 19**.
Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
