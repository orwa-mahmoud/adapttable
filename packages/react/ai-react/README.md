# `@adapttable/ai-react`

<!-- clips: react/mantine ai -->

**AI**: ask the assistant for a view, then approve a change

[![Mantine data table: the assistant changes the view, proposes an edit, and applies it once it is approved](https://adapttable-media.orwamahmoud.com/react/mantine/ai-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)

<!-- /clips -->

React bindings for AdaptTable AI. `tableAgent` publishes a live capability
manifest from a table. `useTableAssistant` owns the conversation.

Use these bindings with any model/backend bridge. A ready chat surface lives
in each kit's optional `@adapttable/<kit>/assistant` subpath; it is not required.

```bash
npm install @adapttable/ai-react
```

With pnpm, write `pnpm add` in place of `npm install`. The table itself comes
from a kit such as `@adapttable/mantine`.

```ts
import { tableAgent, useTableAssistant } from "@adapttable/ai-react";
```

`@adapttable/ai` is installed transitively. Add it as a direct dependency only
when your application imports its provider-neutral helpers itself.

`@adapttable/ai` stays React-free. Kit widgets stay on
`@adapttable/<kit>/assistant`.

Requires React and React DOM **18 or 19**.
Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## See it work

`tableAgent` plus the kit assistant — same clips as `@adapttable/ai`.

**Filter, sort, and page size** — active people, salary high first, then 10 rows a page

![filter-sort](https://adapttable.orwamahmoud.com/media/ai/parts/filter-sort.gif)

**Group and aggregate** — group by team, average then min salary, then only active

![group-average](https://adapttable.orwamahmoud.com/media/ai/parts/group-average.gif)

**Date range** — only rows that started between 2020 and 2022

![date-range](https://adapttable.orwamahmoud.com/media/ai/parts/date-range.gif)

**Column management** — hide Person, show it again, Status first, then pin it

![column-management](https://adapttable.orwamahmoud.com/media/ai/parts/column-management.gif)

[Integration guide](https://adapttable.orwamahmoud.com/ai-integrations/) ·
[API reference](https://adapttable.orwamahmoud.com/ai/)
