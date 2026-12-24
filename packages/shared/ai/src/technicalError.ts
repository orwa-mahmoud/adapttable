/**
 * Which failures are worded for whoever is debugging the connection.
 *
 * A transport's own errors name statuses, events and formats. A reader gets a
 * sentence for them, and the host gets the error itself. An error a host or a
 * backend worded is shown as it is written.
 */

/** Shared by name, so the entries of this package agree on it. */
const TECHNICAL = Symbol.for("adapttable.ai.technical-error");

/** The code a surface turns into the sentence for a failed request. */
export const REQUEST_FAILED = "request-failed";
/** The code a surface turns into the sentence for an undo that did not run. */
export const UNDO_FAILED = "undo-failed";

function word<T>(error: T, byTransport: boolean): T {
  if (error instanceof Error) {
    Object.defineProperty(error, TECHNICAL, {
      value: byTransport,
      configurable: true,
    });
  }
  return error;
}

/** Say that a transport worded this error, and hand it back. */
export function technical<T>(error: T): T {
  return word(error, true);
}

/** Say that the backend worded this error itself, and hand it back. */
export function backendWorded<T>(error: T): T {
  return word(error, false);
}

/** Whether a transport worded this error. */
export function isTechnical(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error as { readonly [TECHNICAL]?: boolean })[TECHNICAL] === true
  );
}
