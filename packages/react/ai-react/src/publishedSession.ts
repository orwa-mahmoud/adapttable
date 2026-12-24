/**
 * The session a table publishes to the components inside it.
 *
 * A reader learns what the table offers now by rendering with a new value, so
 * every render publishes another object over the same session. The assistant
 * starts over when its session is replaced, so it asks for the one session
 * behind them.
 */
import type { AgentSession } from "@adapttable/ai";

const sessions = /* @__PURE__ */ new WeakMap<AgentSession, AgentSession>();

/**
 * A new value over the table's session.
 *
 * @param session - The controller's session.
 * @returns The value to publish for this render.
 */
export function publishedSession(session: AgentSession): AgentSession {
  const published: AgentSession = {
    catalog: () => session.catalog(),
    describe: (key) => session.describe(key),
    execute: (key, args, expectedRevision, idempotencyKey, signal) =>
      session.execute(key, args, expectedRevision, idempotencyKey, signal),
    manifest: () => session.manifest(),
  };
  sessions.set(published, session);
  return published;
}

/**
 * The table's session behind a published value.
 *
 * @param session - A published value, or a session the host built itself.
 * @returns The same session for every value one table publishes.
 */
export function sessionBehind(
  session: AgentSession | undefined
): AgentSession | undefined {
  return session && (sessions.get(session) ?? session);
}
