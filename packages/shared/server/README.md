# @adapttable/server

Read an [AdaptTable](https://adapttable.orwamahmoud.com/) query on the server, safely. It turns the table's URL
into one typed query, drops every column and filter you did not allow, and caps the page
size.

**[Guide](https://adapttable.orwamahmoud.com/server-queries/)** · **[Client and server data](https://adapttable.orwamahmoud.com/data-tiers/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

```bash
npm install @adapttable/server
```

```ts
import { parseTableQuery } from "@adapttable/server";

export async function GET(request: Request) {
  const query = parseTableQuery(request, {
    columns: ["name", "team", "budget"],
    maxLimit: 100,
  });

  if (query.rejected.length > 0) {
    // Optional: be strict instead of forgiving.
    return Response.json({ error: query.rejected }, { status: 400 });
  }

  return Response.json(await people(query));
}
```

## Typed filters

Name each filter's type, and its operator and value are checked before you see them:

```ts
const query = parseTableQuery(request, {
  columns: ["name", "team", "budget", "hiredAt"],
  filters: {
    name: "text",
    team: "multiSelect",
    budget: "numberRange",
    hiredAt: "dateRange",
  },
});

query.typedFilters;
// {
//   name:    { type: "text", op: "contains", value: "ada" },
//   team:    { type: "multiSelect", op: "in", values: ["Core", "R&D"] },
//   budget:  { type: "numberRange", op: "between", min: 1000, max: 5000 },
//   hiredAt: { type: "dateRange", op: "gte", from: "2024-01-01" },
// }
```

The table's own `FilterDef` list works as the schema too, so the browser and the server
[share one definition](https://adapttable.orwamahmoud.com/server-queries/).

## What comes back

| Field                     | What it holds                                            |
| ------------------------- | -------------------------------------------------------- |
| `page`, `limit`, `offset` | The page, capped at your `maxLimit`                      |
| `cursor`                  | The cursor, when the table pages by cursor               |
| `search`                  | The search text                                          |
| `sort`                    | Every sort level, outermost first                        |
| `filters`, `typedFilters` | The column filters, as text or typed                     |
| `filterTree`              | The nested AND/OR filter                                 |
| `groupBy`                 | The grouping columns, with `groupAggregates` beside them |
| `pivot`                   | The pivot's rows, columns and measures                   |
| `rejected`                | What was refused, with the reason                        |

## Why validate it

The table puts its whole state in the URL, which is what makes a view
shareable and a page reloadable. The moment that URL reaches a backend it
stops being state and becomes **user input**: `limit=999999`,
`sort=password:asc`, a filter on a column that is not in the table at all.

## Features

- **Validation, not just parsing** — you give it the columns a client is
  allowed to name, and everything else is dropped. A column name chosen by
  the caller never reaches your database.
- **Never throws** — a stale bookmark or a hand-edited link degrades to a
  simpler table instead of an error page, and everything refused is reported
  in `rejected` so a route that would rather answer 400 can.
- **The whole query** — page, limit and offset, search, the multi-sort chain,
  grouping and its per-column aggregation, column filters, the advanced filter tree, the pivot
  configuration, and the cursor.
- **All-or-nothing filter trees** — dropping one condition out of an AND
  quietly widens the result set, so an unknown field discards the tree rather
  than a branch of it.
- **Any framework** — takes a `Request`, a `URL`, a query string or
  `URLSearchParams`, so Next.js route handlers, Remix loaders and Server
  Actions all work without an adapter.
- **Backend-agnostic** — no ORM, no SQL. It describes what was asked for;
  what you do with it is yours.
- **No React** — the codecs come from `@adapttable/core/query`, the entry with
  no hooks and no client boundary, so an Express or Fastify service installs a
  4.7 KiB parser and not a UI library.

## Documentation

[Server queries](https://adapttable.orwamahmoud.com/server-queries/) · [Client and server data](https://adapttable.orwamahmoud.com/data-tiers/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
