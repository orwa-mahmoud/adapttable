/**
 * The row window a long table loads by itself.
 *
 * The one place the plain body's graph names the window, and only through a
 * dynamic import, so TanStack stays out of a plain table's first load. A
 * failed request is not repeated in the same document: the table then draws
 * every row.
 */

import { devWarn } from "@adapttable/core/binding";

import type { AutoWindow } from "./AutoWindow";

/** What the plain body knows about the window's code. */
export type LoadedWindow = typeof AutoWindow | "failed" | undefined;

let loaded: LoadedWindow;
let request: Promise<void> | undefined;
const listeners = new Set<() => void>();

/** The window's component once its code is there. */
export function loadedWindow(): LoadedWindow {
  return loaded;
}

/** A server never has the window: it draws every row. */
export function serverWindow(): LoadedWindow {
  return undefined;
}

/** Hear when the window's code arrives or fails. */
export function onWindowLoaded(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Ask for the window's code, once per document. */
export function loadWindow(): void {
  request ??= import("./AutoWindow")
    .then((module) => {
      loaded = module.AutoWindow;
    })
    .catch((error: unknown) => {
      loaded = "failed";
      const detail =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      devWarn(
        `The row window did not load, so the table draws every row. Reload the page to try again.\n${detail}`
      );
    })
    .then(() => {
      listeners.forEach((listener) => listener());
    });
}
