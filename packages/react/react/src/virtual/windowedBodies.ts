/**
 * Where a row window beside a table's body leaves the rows it chose.
 *
 * The body is drawn after the window in the same pass and reads its rows by
 * the chrome both were given, so an update of the table draws the rows once.
 * A scroll moves the window alone, and the body then hears of it.
 */

import type { TableChrome } from "../chrome/tableChromeContract";
import type { ChromeBodyData } from "./chromeBodyShared";

/** The rows of one pass, with the scroll that brings a row among them. */
export interface WindowedBody<TRow> {
  readonly body: ChromeBodyData<TRow>;
  readonly scrollToRow: (row: TRow) => void;
}

/** One table's meeting point of window and body. */
export interface WindowedBodies<TRow> {
  /** The rows chosen for this chrome. */
  read(chrome: TableChrome<TRow>): WindowedBody<TRow> | undefined;
  /** Leave the rows chosen for this chrome. */
  write(chrome: TableChrome<TRow>, windowed: WindowedBody<TRow>): void;
  /** Tell the body that the window moved without it. */
  move(): void;
  /** How many times it moved. */
  moves(): number;
  /** Hear each move. */
  subscribe(listener: () => void): () => void;
}

/** Make the meeting point of one table. */
export function createWindowedBodies<TRow>(): WindowedBodies<TRow> {
  const bodies = new WeakMap<TableChrome<TRow>, WindowedBody<TRow>>();
  const listeners = new Set<() => void>();
  let moves = 0;
  return {
    read: (chrome) => bodies.get(chrome),
    write: (chrome, windowed) => {
      bodies.set(chrome, windowed);
    },
    move: () => {
      moves += 1;
      listeners.forEach((listener) => listener());
    },
    moves: () => moves,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
