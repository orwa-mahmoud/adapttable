/**
 * What the table behind a session holds for the panel beside it.
 *
 * `execute` waits while a write is with the reader. A panel mounted outside the
 * table is handed the session alone, so without this it could neither show the
 * question nor say that there is one, and the turn would wait for ever.
 */
import type { AssistantTableState } from "./assistantBinding";
import type { AgentSession } from "./typesTable";

/** One table's state, as the panel beside it reads it. */
export interface SessionTable {
  /** The state now, or `null` while the table is not on the page. */
  readonly read: () => AssistantTableState | null;
  /** Told when {@link SessionTable.read} would answer something else. */
  readonly subscribe: (listener: () => void) => () => void;
}

/** Shared by every copy of the package an app may hold. */
const TABLE = /* @__PURE__ */ Symbol.for("adapttable.agent.sessionTable");

/** Say which table a session belongs to. */
export function setSessionTable(
  session: AgentSession,
  table: SessionTable
): void {
  Object.defineProperty(session, TABLE, { value: table });
}

/** The table behind a session, when a table agent made it. */
export function sessionTableOf(
  session: AgentSession | undefined
): SessionTable | undefined {
  return (session as { readonly [TABLE]?: SessionTable } | undefined)?.[TABLE];
}
