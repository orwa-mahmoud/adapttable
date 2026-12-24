# Realtime React data table — live row updates, websockets

▶ **See it working:** [watch rows patch in on the Mantine demo](https://adapttable.orwamahmoud.com/react/demo/mantine/realtime/) — budgets change while you read them; sort and selection hold. The same page exists for MUI, Chakra, antd, Radix, Base UI, shadcn and Tailwind.

A realtime table is one whose rows update as data arrives — a websocket, a
poll, another tab. AdaptTable does not open the socket. You do. When a change
lands, you patch the rows you already hold. There is no `realtime` prop.

**Related:** [Inline cell editing](./cell-editing.md) · [API](./api.md) ·
[Data tiers](./data-tiers.md)

## Apply a patch

`applyRowPatches` updates the array you pass as `data`. Untouched rows keep
their object identity, so React does not redraw the whole page, and scroll,
sort, filters and selection survive.

```tsx
import { applyRowPatches, updateRow } from "@adapttable/core";
import { type ColumnDef, DataTable } from "@adapttable/mantine";
import { useEffect, useState } from "react";

interface Person {
  id: string;
  name: string;
  budget: number;
}

const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "budget" }];
const byId = (row: Person) => row.id;

export function People({ initial }: { initial: Person[] }) {
  const [rows, setRows] = useState(initial);

  useEffect(() => {
    // Your socket or poll: one message names a row and its new budget.
    const feed = new BroadcastChannel("budgets");
    feed.onmessage = ({ data }: MessageEvent<Person>) =>
      setRows((current) =>
        applyRowPatches(
          current,
          [updateRow(data.id, { budget: data.budget })],
          byId
        )
      );
    return () => feed.close();
  }, []);

  return <DataTable data={rows} columns={columns} rowKey={byId} />;
}
```

`applyRowPatches` hands back the kind of array it was given: an ordinary array
for rows in a `useState([…])`, a `readonly` one for rows you hold read-only.

`insertRow`, `updateRow`, `upsertRow` and `removeRow` build the batch. A later
patch sees what an earlier one did.

## Row identity

An update keeps the row's id. `updateRow` whose changes would give the row a
new id is refused with an error that names `rekeyRow`. To change an id, rekey
the row:

```ts
setRows(applyRowPatches(rows, [rekeyRow("draft-7", { id: "INV-1042" })], byId));
```

The row keeps its place, and a later patch in the same batch finds it by the
new id. A new id another row already holds throws `RowIdConflictError`
(`from`, `to`) and leaves the rows as they were; an id no row holds does
nothing. `rowRekeys(log)` reads, from a `RowPatchLog`, each row's id before the
batch and after it, with chained rekeys collapsed.

Patches stored or sent as id-changing updates read as rekeys with
`applyRowPatches(rows, patches, byId, { rekeyUpdates: true })`. A row patch
stream already applies its frames that way (`STREAMED_ROW_PATCHES`), and it
accepts `{ type: "rekey", id, changes }` frames.

Hand the rekeyed array back as `data`, or as the rows of a source you build
(`useFrontendData`, `useServerData`), and everything the table keeps by row id
moves with the row in the same change, in React, Vue and Angular alike: a
selected row stays selected (a host that holds `selectedIds` hears
`onSelectionChange` with the new id), a pinned row keeps its side and place, an
open detail or tree node stays open, a focused cell keeps the keyboard focus,
undo and redo still reach the row, and an open editor keeps its draft, its dirty
mark, its validation and save errors and any conflict question. A copy of the
array, or new rows that are not a patch of the old, move nothing.

## Incremental re-evaluation

Hand the array `applyRowPatches` returns back as `data` — do not spread it.
The result carries a `rowPatchLog`; `useFrontendData` continues the live
view and re-runs search, filters, sort, grouping and aggregates for the
rows the patch touched, not the whole set. A copy (`[...patched]`) drops
the log and rebuilds everything, which is how the scale bench's full-rebuild
arm is built.

```tsx
setRows(applyRowPatches(rows, [updateRow(id, { budget })], byId));
```

`createIncrementalView` / `applyRowPatchesToView` /
`applyRowPatchLogToView` are the same engine if you hold the snapshot
yourself. All eight React adapters share it, including the mobile card layout.

The scale demo measures both pipelines: `?patch=200` spreads (full rebuild)
and `?patch=200&incremental=1` keeps the log. `node scripts/bench.mjs
--only patch` prints the burst times. Measured on the showcase production
build (Apple M1 Max, Chromium 151), 200 updates on 20,000 rows through the
live Mantine table take **4.9 s** as full rebuilds and **0.97 s**
incrementally (**5.0×**) — recorded in
[`scripts/bench-runs/2026-09-23.json`](https://github.com/orwa-mahmoud/adapttable/blob/main/scripts/bench-runs/2026-09-23.json).

## Live patches over WebSocket or SSE

`@adapttable/react/stream` is a separate entry, so a table that never opens
a socket never downloads one. `useRowPatchStream` binds a WebSocket or an
SSE endpoint to the rows you already own. Frames become ordinary row
patches and go back through your setter — filters, sort, grouping and
aggregates happen the way they do for any other change.

```tsx
import { type ColumnDef, DataTable } from "@adapttable/mantine";
import { useRowPatchStream } from "@adapttable/react/stream";
import { useState } from "react";

interface Person {
  id: string;
  name: string;
  budget: number;
}

const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "budget" }];
const byId = (row: Person) => row.id;

export function LiveTable({ initial }: { initial: Person[] }) {
  const [rows, setRows] = useState(initial);
  const stream = useRowPatchStream({
    websocket: "wss://api.example.com/rows",
    getRowId: byId,
    onPatch: setRows,
  });

  return (
    <>
      {stream.status === "reconnecting" && <span>Reconnecting…</span>}
      <DataTable data={rows} columns={columns} rowKey={byId} />
    </>
  );
}
```

### The wire format is the patch shape

A frame is one patch, or an array of them, as JSON — the same shapes
`applyRowPatches` takes:

```json
[
  { "type": "insert", "row": { "id": "9", "name": "Ada" }, "at": 0 },
  { "type": "update", "id": "3", "changes": { "status": "active" } },
  { "type": "upsert", "row": { "id": "4", "name": "Bo" } },
  { "type": "rekey", "id": "draft-7", "changes": { "id": "INV-1042" } },
  { "type": "remove", "id": "7" }
]
```

A server that already speaks this needs no translation. One that speaks
something else supplies `parse`. **Nothing from the wire is trusted.** A
frame that is not JSON, an entry that is not an object, an update with no
`changes`, a remove with no id — each is dropped rather than applied. One
malformed frame cannot empty a table, and it does not take the connection
down either.

### Connection state

`status` is one of `idle`, `connecting`, `open`, `reconnecting`, `error` or
`closed`. The hook also returns `error` (the reason, or `null`) and
`close()`. `isStreamLive` and
`isStreamSettled` are the two questions worth asking:

|                |                                                            |
| -------------- | ---------------------------------------------------------- |
| `idle`         | No url, or `enabled: false`. Nothing is open.              |
| `connecting`   | Opening for the first time.                                |
| `open`         | Receiving.                                                 |
| `reconnecting` | Dropped; a retry is scheduled.                             |
| `error`        | Gave up — retries spent, or no socket in this environment. |
| `closed`       | You called `close()`.                                      |

A closed stream stays closed until the address, the transport or `enabled`
changes. To pause and resume, use `enabled`.

A dropped **WebSocket** is reopened here, after `reconnect.delayMs`
(1000 ms by default) and at most `reconnect.maxAttempts` times (unlimited
by default). An
**EventSource** reconnects on its own, so it is left to do that and simply
reported as `reconnecting` — retrying alongside it would give the server
two subscriptions for one table.

```tsx
useRowPatchStream({
  eventSource: "https://api.example.com/rows/stream",
  event: "patch", // defaults to "message"
  getRowId: (row) => row.id,
  onPatch: setRows,
});
```

An authenticated connection, a wrapper, or a test double is `createWebSocket` /
`createEventSource`; `protocols` passes WebSocket subprotocols. `onPatches`
receives each frame's parsed patches, right after `onPatch` got the updater for
them. `parseRowPatchFrame` is the default parser, exported for reuse in a custom
`parse`. `openRowPatchStream` from `@adapttable/core/stream` is the same
connector without React — frames in, status out.

`enabled: false` keeps everything idle — nothing is opened, nothing retries.
The table never owns your rows. `onPatch` hands you an updater, so it drops
straight into a `useState` setter and never races a concurrent update.

## Flash the cells that moved

A number that quietly becomes a different number is a number nobody
notices. `useChangedCellFlash` from the same `/stream` entry tracks the
cells a patch changed and answers `isFlashing(rowId, columnKey)`. Pass
that into the table as `isCellFlashing`; kits set `data-flash` on the cell and on the matching
card value, and your stylesheet decides what the pulse looks like — the
same seam `data-dirty` already uses.

It is off by default. `prefers-reduced-motion` is a hard opt-out of the
pulse (unlike `useHighlight`, which still marks the row and holds it
steady). An update is diffed, so a field sent back unchanged stays dark.
An insert marks the whole row; a remove has no cells left to mark.
`durationMs` sets how long a cell stays marked (1200 ms by default). The
result also offers `isRowFlashing(rowId)`, `flashProps(rowId, columnKey)`
for custom cells, and `clear()`.

```tsx
import { rowPatchLog } from "@adapttable/core";
import { type ColumnDef, DataTable } from "@adapttable/mantine";
import {
  useChangedCellFlash,
  useRowPatchStream,
} from "@adapttable/react/stream";
import { useState } from "react";

interface Person {
  id: string;
  name: string;
  budget: number;
}

const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "budget" }];
const byId = (row: Person) => row.id;

export function LiveTable({ initial }: { initial: Person[] }) {
  const [rows, setRows] = useState(initial);
  const flash = useChangedCellFlash({ enabled: true });
  useRowPatchStream({
    websocket: "wss://api.example.com/rows",
    getRowId: byId,
    onPatch: (update) => {
      setRows((prev) => {
        const next = update(prev);
        const log = rowPatchLog(next);
        if (log) flash.mark(log.events);
        return next;
      });
    },
  });

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={byId}
      isCellFlashing={flash.isFlashing}
    />
  );
}
```

## What this page is not

A websocket that changes the row **under an open editor** is a conflict, not
this page. That lives under [cell editing](./cell-editing.md#live-update-conflicts).

## Notes

- Works in all eight React adapters. The demo is the same feed on each kit.
- The table never owns your data. A patch is a new array you hand back.
- [API reference](./api.md) lists `applyRowPatches`, `applyRowPatchesWithLog`
  and the patch shapes.
