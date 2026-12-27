/**
 * A live stream of patches, bound to the rows a host already owns.
 *
 * The table never holds the data, and a socket does not change that: this
 * hook parses frames into patches, applies them with `applyRowPatches`, and
 * hands the result back through the host's own setter. Everything the table
 * does about it — re-filtering, re-sorting, aggregates — is the ordinary
 * incremental path, because a patched array is a patched array whether it
 * arrived from a websocket or a button.
 *
 * ```tsx
 * const [rows, setRows] = useState(initial);
 * const stream = useRowPatchStream({
 *   websocket: "wss://api/rows",
 *   getRowId: (row) => row.id,
 *   onPatch: setRows,
 * });
 * ```
 */

import type {
  RowPatch,
  RowPatchStreamReconnect,
  RowPatchStreamStatus,
  StreamSocket,
} from "@adapttable/core";
import type { RowPatchStreamState } from "@adapttable/core/binding";
import {
  openRowPatchStream,
  parseRowPatchFrame,
  type RowPatchUpdater,
  rowPatchUpdater,
} from "@adapttable/core/stream";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useKept } from "../hooks/useKept";
import { useLatest } from "../hooks/useLatest";
export type { RowPatchStreamState } from "@adapttable/core/binding";

/**
 * What {@link useRowPatchStream} needs.
 *
 * @public
 */
export interface UseRowPatchStreamOptions<TRow> {
  /** WebSocket url. Takes precedence over `eventSource`. */
  websocket?: string;
  /** EventSource url. */
  eventSource?: string;
  /** Named SSE event to listen for. Defaults to `message`. */
  event?: string;
  /** WebSocket subprotocols. */
  protocols?: string | string[];
  /** Retry policy for a dropped WebSocket. */
  reconnect?: RowPatchStreamReconnect;
  /** Row identity — the table's own `rowKey`. */
  getRowId: (row: TRow) => string;
  /**
   * Apply the patched rows. Receives an updater, so it drops straight into
   * a `useState` setter and never races a concurrent update.
   */
  onPatch: (update: RowPatchUpdater<TRow>) => void;
  /**
   * Turn a frame into patches. Defaults to `parseRowPatchFrame`, which
   * reads the table's own patch shape as JSON. Supply this when the server
   * speaks something else.
   */
  parse?: (frame: string) => readonly RowPatch<TRow>[];
  /** Open the connection. Defaults to true; `false` keeps it idle. */
  enabled?: boolean;
  /** Called after each batch is applied, with what arrived. */
  onPatches?: (patches: readonly RowPatch<TRow>[]) => void;
  /**
   * Build the WebSocket yourself — an authenticated one, a wrapper, a fake in
   * a test. Omit it and the platform's own `WebSocket` is used.
   */
  createWebSocket?: (
    url: string,
    protocols?: string | string[]
  ) => StreamSocket | undefined;
  /** Build the EventSource yourself. Same reasons as `createWebSocket`. */
  createEventSource?: (url: string) => StreamSocket | undefined;
}

/**
 * Bind a patch stream to a host's rows.
 *
 * @typeParam TRow - The row type.
 * @param options - See {@link UseRowPatchStreamOptions}.
 * @returns The connection state; inert while `enabled` is false.
 *
 * @public
 */
export function useRowPatchStream<TRow>(
  options: UseRowPatchStreamOptions<TRow>
): RowPatchStreamState {
  const [status, setStatus] = useState<RowPatchStreamStatus>("idle");
  const [error, setError] = useState<Error | null>(null);
  // Everything the frame handler reads lives behind a ref: a host writes
  // `onPatch` and `parse` inline, and re-opening the socket on every render
  // would drop frames for a living.
  const latest = useLatest(options);
  const handle = useRef<{ close: () => void } | null>(null);

  const {
    websocket,
    eventSource,
    event,
    protocols: suppliedProtocols,
    enabled = true,
    reconnect,
  } = options;
  // Hosts commonly supply this list inline. A status update must not close
  // the socket merely because the next render allocates an equivalent list.
  const protocolsKey = JSON.stringify(suppliedProtocols ?? null);
  const protocols = useMemo(
    () => (JSON.parse(protocolsKey) as string | string[] | null) ?? undefined,
    [protocolsKey]
  );
  const hasWebSocketFactory = options.createWebSocket !== undefined;
  const hasEventSourceFactory = options.createEventSource !== undefined;
  const delayMs = reconnect?.delayMs;
  const maxAttempts = reconnect?.maxAttempts;

  // An empty URL names no stream, so a host can pass both and fill in one.
  const wanted = enabled && (Boolean(websocket) || Boolean(eventSource));

  useEffect(() => {
    if (!wanted) return;
    const stream = openRowPatchStream({
      websocket,
      eventSource,
      event,
      protocols,
      reconnect: { delayMs, maxAttempts },
      // Only forwarded when the host actually supplied one — passing an
      // always-present wrapper would hide the platform's own constructor,
      // which is what an ordinary app relies on.
      createWebSocket: hasWebSocketFactory
        ? (url, subprotocols) =>
            latest.current.createWebSocket?.(url, subprotocols)
        : undefined,
      createEventSource: hasEventSourceFactory
        ? (url) => latest.current.createEventSource?.(url)
        : undefined,
      onStatus: (next, reason) => {
        setStatus(next);
        setError(reason);
      },
      onMessage: (frame) => {
        const current = latest.current;
        const parse = current.parse ?? parseRowPatchFrame<TRow>;
        const patches = parse(frame);
        if (patches.length === 0) return;
        current.onPatch(rowPatchUpdater(patches, current.getRowId));
        current.onPatches?.(patches);
      },
    });
    handle.current = stream;
    return () => {
      stream.close();
      handle.current = null;
      // Turned off is idle, not closed: that is where the next stream starts.
      setStatus("idle");
      setError(null);
    };
  }, [
    wanted,
    websocket,
    eventSource,
    event,
    protocols,
    delayMs,
    maxAttempts,
    hasWebSocketFactory,
    hasEventSourceFactory,
    latest,
  ]);

  const close = useCallback(() => {
    handle.current?.close();
  }, []);

  return useKept({
    status: wanted ? status : "idle",
    error: wanted ? error : null,
    close,
  });
}
