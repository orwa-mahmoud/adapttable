/**
 * Live row patches — `@adapttable/react/stream`.
 *
 * A separate entry point, so a table that never opens a socket never
 * downloads one. Bind a WebSocket or an SSE endpoint to the rows a host
 * already owns; the frames become ordinary row patches, and everything
 * downstream — filters, sort, grouping, aggregates — is the path a patch
 * already takes.
 *
 * ```tsx
 * import { useRowPatchStream } from "@adapttable/react/stream";
 *
 * const [rows, setRows] = useState(initial);
 * const stream = useRowPatchStream({
 *   websocket: "wss://api/rows",
 *   getRowId: (row) => row.id,
 *   onPatch: setRows,
 * });
 * ```
 * `useChangedCellFlash` lives here too: a patch that changes a cell nobody
 * touched should say so, briefly, and only when the reader has not asked for
 * reduced motion.
 */
export {
  type ChangedCellFlashState,
  useChangedCellFlash,
  type UseChangedCellFlashOptions,
} from "./rows/changedCellFlash";
export {
  type RowPatchStreamState,
  useRowPatchStream,
  type UseRowPatchStreamOptions,
} from "./stream/useRowPatchStream";
export type { RowPatch, RowPatchEvent } from "@adapttable/core";
export {
  type OpenRowPatchStreamOptions,
  type RowPatchStreamHandle,
  type RowPatchStreamReconnect,
  type StreamSocket,
  type StreamSocketEvent,
} from "@adapttable/core";
export { type RowPatchStreamStatus } from "@adapttable/core";
export type { RowPatchUpdater } from "@adapttable/core/stream";
export { openRowPatchStream } from "@adapttable/core/stream";
export { parseRowPatchFrame } from "@adapttable/core/stream";
export { isStreamLive, isStreamSettled } from "@adapttable/core/stream";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnDef` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type {
  InsertPatch,
  RemovePatch,
  UpdatePatch,
  UpsertPatch,
} from "@adapttable/core";
