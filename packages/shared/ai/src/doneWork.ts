/**
 * What a turn had already done when its transport failed.
 *
 * Some transports run each call as it arrives, and an HTTP turn may take
 * several rounds, so a connection can break after the table has changed. The
 * failure then carries the results, and the conversation still shows them.
 */
import type { AssistantTransportReply } from "./assistantContracts";

/** Shared by name, so the entries of this package agree on it. */
const DONE = Symbol.for("adapttable.ai.done-work");

/** Put the results a turn had on the error that ends it, and hand it back. */
export function withDoneWork<T>(error: T, done: AssistantTransportReply): T {
  if (error instanceof Error && done.results?.length) {
    Object.defineProperty(error, DONE, { value: done, configurable: true });
  }
  return error;
}

/** The results an error carries, when it does. */
export function doneWorkOf(
  error: unknown
): AssistantTransportReply | undefined {
  return error instanceof Error
    ? (error as { readonly [DONE]?: AssistantTransportReply })[DONE]
    : undefined;
}

/** What a turn has said and done so far, as the reply a transport gives. */
export function turnReply({
  text,
  results,
  keys,
  subjects,
}: AssistantTransportReply): AssistantTransportReply {
  return { text, results, keys, subjects };
}
