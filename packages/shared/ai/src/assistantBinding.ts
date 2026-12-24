/**
 * What every framework binding of the assistant computes the same way.
 *
 * A binding supplies its framework's subscription and lifecycle; the mapping
 * from its options and the table's feature state to the controller's inputs,
 * and from the controller's snapshot to the fields a panel renders, is one
 * answer and lives here.
 */
import type { AgentApprovalPending, AgentProgress } from "@adapttable/core";
import type {
  AgentAlwaysAllowState,
  AgentViewState,
} from "@adapttable/core/binding";

import type {
  AssistantAudio,
  AssistantResumeHandle,
  AssistantSuggestion,
  AssistantTransport,
} from "./assistantContracts";
import type {
  AssistantAllowance,
  AssistantInterruption,
  AssistantMessage,
  AssistantStatus,
  AssistantUndoOffer,
  TableAssistantInputs,
  TableAssistantSnapshot,
  TableAssistantStore,
} from "./assistantStoreTypes";
import type { AlwaysAllowedState } from "./binding";
import type { AgentContextInputs } from "./context";
import type { AgentSession } from "./typesTable";

/**
 * What a table publishes to a panel through feature state. A panel outside
 * the table reads none of it and passes the same facts as options instead.
 *
 * @public
 */
export interface AssistantTableState {
  /** The write waiting on the reader, if one is. */
  readonly approval?: AgentApprovalPending | null;
  /** What the reader has waved through, and how to take it back. */
  readonly alwaysAllow?: AgentAlwaysAllowState | null;
  /** The table's reader of its live view and filters. */
  readonly viewState?: AgentViewState | null;
  /** How far the capability now running has got. */
  readonly progress?: AgentProgress | null;
}

/**
 * A binding's assistant options, as far as the controller reads them.
 *
 * `approval`, `progress` and `alwaysAllow` are for a panel mounted outside the
 * table, which has no feature state to read; when given they win over it.
 *
 * @public
 */
export interface AssistantBindingOptions extends Omit<
  TableAssistantInputs,
  "approval" | "progress" | "alwaysAllowed" | "onRevokeAlwaysAllow"
> {
  /** The write waiting on the reader, for a panel outside the table. */
  readonly approval?: AgentApprovalPending | null;
  /** The running capability's progress, for a panel outside the table. */
  readonly progress?: AgentProgress | null;
  /** What the reader has waved through, for a panel outside the table. */
  readonly alwaysAllow?: AlwaysAllowedState;
}

/** The option when it was given, else the table's own, else nothing. */
function given<T>(own: T | null | undefined, table: T | null | undefined) {
  return own !== undefined ? (own ?? null) : (table ?? null);
}

/**
 * The controller's inputs from a binding's options and the table's state.
 *
 * The host's own reader of the view wins; otherwise the table's, which is what
 * makes per-turn undo work without a host lifting page and sort into its own
 * state. A write waiting on the reader parks the turn unless the host says
 * otherwise.
 *
 * @public
 */
export function tableAssistantInputs(
  options: AssistantBindingOptions,
  table: AssistantTableState
): TableAssistantInputs {
  const approval = given(options.approval, table.approval);
  const allow = options.alwaysAllow ?? table.alwaysAllow ?? undefined;
  const reader = table.viewState;
  const contextInputs =
    options.contextInputs ??
    (reader ? () => reader.read() as AgentContextInputs : undefined);
  return {
    session: options.session,
    transport: options.transport,
    transportKey: options.transportKey,
    suggestions: options.suggestions,
    awaitingApproval: options.awaitingApproval ?? approval !== null,
    approval,
    progress: given(options.progress, table.progress),
    ...(contextInputs ? { contextInputs } : {}),
    ...(options.onDetach ? { onDetach: options.onDetach } : {}),
    ...(options.messages ? { messages: options.messages } : {}),
    ...(options.onMessagesChange
      ? { onMessagesChange: options.onMessagesChange }
      : {}),
    ...(options.conversation === undefined
      ? {}
      : { conversation: options.conversation }),
    ...(options.resumeHandle ? { resumeHandle: options.resumeHandle } : {}),
    ...(allow
      ? {
          alwaysAllowed: allow.capabilities,
          onRevokeAlwaysAllow: allow.revoke,
        }
      : {}),
  };
}

/**
 * The undo offer as a panel draws it. `blockedCode` is a token the labels
 * translate — the panel never shows a reader a code.
 *
 * @public
 */
export interface AssistantUndoView {
  /** The assistant message the offer belongs to. */
  readonly messageId: string;
  /** Whether the control is live right now. */
  readonly available: boolean;
  /** Why it is not, as a label token, when it is not. */
  readonly blockedCode?: string;
}

/** The undo offer as a panel draws it, or `null` when there is none. @public */
export function assistantUndoView(
  undo: AssistantUndoOffer | null
): AssistantUndoView | null {
  if (!undo) return null;
  return {
    messageId: undo.messageId,
    available: undo.available,
    ...(undo.blocked ? { blockedCode: undo.blocked.code } : {}),
  };
}

/**
 * What a panel renders from one snapshot, before the binding adds its own
 * open state and the approval it reads.
 *
 * @public
 */
export type TableAssistantFields = Pick<
  TableAssistantSnapshot,
  | "messages"
  | "draft"
  | "interrupted"
  | "resumable"
  | "status"
  | "busy"
  | "progress"
  | "alwaysAllowed"
  | "suggestions"
  | "error"
  | "errorCode"
> &
  Pick<
    TableAssistantStore,
    | "setDraft"
    | "send"
    | "sendClip"
    | "stop"
    | "resume"
    | "clear"
    | "answer"
    | "undoTurn"
    | "undoAction"
    | "revokeAlwaysAllow"
    | "runSuggestion"
  > & { readonly undo: AssistantUndoView | null };

/**
 * The snapshot's fields and the store's actions, as one object a panel
 * renders from.
 *
 * @public
 */
export function tableAssistantFields(
  state: TableAssistantSnapshot,
  store: TableAssistantStore
): TableAssistantFields {
  return {
    messages: state.messages,
    draft: state.draft,
    setDraft: store.setDraft,
    send: store.send,
    sendClip: store.sendClip,
    stop: store.stop,
    resume: store.resume,
    interrupted: state.interrupted,
    resumable: state.resumable,
    clear: store.clear,
    status: state.status,
    busy: state.busy,
    progress: state.progress,
    answer: store.answer,
    undo: assistantUndoView(state.undo),
    undoTurn: store.undoTurn,
    undoAction: store.undoAction,
    alwaysAllowed: state.alwaysAllowed,
    revokeAlwaysAllow: store.revokeAlwaysAllow,
    suggestions: state.suggestions,
    runSuggestion: store.runSuggestion,
    error: state.error,
    errorCode: state.errorCode,
  };
}

/**
 * How a table assistant is configured.
 *
 * A binding publishes this as the options of its hook. The controller reads
 * the latest object rather than reconnecting when that object's identity
 * changes, so a host is not forced to memoize it.
 *
 * @internal
 */
export interface TableAssistantOptions {
  /** The live session. Changing it starts a new conversation. */
  readonly session: AgentSession | undefined;
  /**
   * Where a turn goes. Omit and the assistant stays disconnected.
   *
   * May be a fresh object every render — the controller reads the latest one
   * rather than reconnecting on its identity, so a host is not forced to
   * memoize it.
   */
  readonly transport?: AssistantTransport;
  /**
   * Changes when the transport should be re-established.
   *
   * The conversation resets on a new session, because that is a new table.
   * Swapping one transport for another — a backend for a scripted one — is
   * not visible in the object identity, so a host that does it names the
   * change here. A backend transport must never quietly become a simulated
   * one under the same key.
   */
  readonly transportKey?: string;
  /** Everything authored, filtered live against what the table offers. */
  readonly suggestions?: readonly AssistantSuggestion[];
  /** Controlled panel state. Omit for uncontrolled. */
  readonly open?: boolean;
  /** Called on every open/close request, controlled or not. */
  readonly onOpenChange?: (open: boolean) => void;
  /**
   * Whether a write from this conversation is waiting on a human.
   *
   * `execute` does not return while an approval is open, so the turn looks
   * like thinking from in here. Defaults to whether the table has a write
   * waiting on the reader; a host that renders the approval elsewhere — or
   * wires `bridge.approvals` — passes it so the panel can say what is
   * actually happening. The turn is still in flight and still stoppable.
   */
  readonly awaitingApproval?: boolean;
  /**
   * What the reader has waved through, when the panel is mounted outside the
   * table.
   *
   * A panel inside the table reads this from feature state and needs nothing
   * here. One beside it cannot, so a host wires `bridge.alwaysAllowed` and
   * passes what it publishes — the same arrangement `bridge.approvals` and
   * `bridge.viewInputs` already have. Without it a reader can wave a
   * capability through and have no way to take it back.
   */
  readonly alwaysAllow?: AlwaysAllowedState;
  /**
   * Live view and filter data the manifest does not carry.
   *
   * Read when a turn starts and again when it settles, so per-turn undo can
   * tell what the turn moved. A function rather than a value: a fixed object
   * would report that nothing changed.
   */
  readonly contextInputs?: () => AgentContextInputs;
  /**
   * Work that outlived its connection, handed over the moment it does.
   *
   * Durable recovery starts here and ends outside this package: a host that
   * stores the handle where it survives a reload can offer a resume when the
   * reader comes back, and a host that does nothing loses the work with the
   * page.
   */
  readonly onDetach?: (handle: AssistantResumeHandle) => void;
  /** A handle kept from a previous page, to resume into this one. */
  readonly resumeHandle?: AssistantResumeHandle;
  /**
   * The transcript, when your app owns it.
   *
   * Omit it and the conversation lives in the controller. Supply it to load
   * the last conversation from your own API, append a message that arrived on
   * a socket, or keep it where it survives a reload — pass a new array and the
   * panel shows it. Pair it with `onMessagesChange`.
   */
  readonly messages?: readonly AssistantMessage[];
  /** Told whenever the transcript changes, with the whole of it. */
  readonly onMessagesChange?: (messages: readonly AssistantMessage[]) => void;
  /**
   * How much of the conversation travels with each turn.
   *
   * `"full"` (default) sends every earlier message, for a backend that
   * remembers nothing. A number sends that many of the most recent. `0` sends
   * none — the reader's message still travels, and a backend holding its own
   * session supplies the rest. What the reader sees is never trimmed.
   */
  readonly conversation?: "full" | number;
}

/** What a host renders from. @internal */
export interface TableAssistantState {
  readonly status: AssistantStatus;
  /**
   * Whether a turn is in flight and can still be stopped.
   *
   * Separate from {@link TableAssistantState.status}: a write parked on a
   * human approval reports `awaiting-approval` but is still running, and
   * Stop still ends it.
   */
  readonly busy: boolean;
  readonly messages: readonly AssistantMessage[];
  readonly draft: string;
  readonly setDraft: (draft: string) => void;
  /** Send the draft, or the given text. Resolves when the turn settles. */
  readonly send: (text?: string) => Promise<void>;
  /**
   * Send a recording as the reader's turn — pass it as `onClip` to the
   * binding's speech input. The transcript the backend returns becomes the
   * reader's message.
   */
  readonly sendClip: (clip: AssistantAudio) => Promise<void>;
  /** Abort the turn in flight. Safe to call when nothing is in flight. */
  readonly stop: () => void;
  /**
   * Rejoin work a released connection left running.
   *
   * A no-op with nothing to rejoin, which is what `resumable` says.
   */
  readonly resume: () => Promise<void>;
  /**
   * What became of the last turn, when no reply ended it.
   *
   * `"stopped"` is the reader's own decision; `"detached"` is a released
   * connection, where the work may still be running.
   */
  readonly interrupted: AssistantInterruption | undefined;
  /** The work `resume` would rejoin, or nothing. */
  readonly resumable: AssistantResumeHandle | undefined;
  /** Drop the transcript. Refuses while a turn is in flight. */
  readonly clear: () => void;
  /**
   * A write waiting on the reader, or nothing.
   *
   * Hand it to the panel as `approval` and the conversation reviews it —
   * which is where a write asked for in the conversation belongs. The panel
   * draws it only when the approval's presentation names the widget, so
   * passing it costs nothing on a table reviewing elsewhere.
   */
  readonly approval: AgentApprovalPending | null;
  /**
   * How far the capability now running has got, or nothing.
   *
   * Published by the table while a long call works through its rows. It never
   * becomes the receipt: when the turn settles this goes and the receipts say
   * what happened.
   */
  readonly progress: AgentProgress | null;
  /** Answer the pending question and let the turn continue. */
  readonly answer: (answer: { optionId?: string; text?: string }) => void;
  /**
   * Whether the last turn that moved the table can still be put back.
   *
   * Null when no turn moved it. Re-read every render, because the offer ends
   * the moment anything else changes the view. `blockedCode` is a token the
   * labels translate — the panel never shows a reader a code.
   */
  readonly undo: AssistantUndoView | null;
  /** Put that turn back. A no-op once the offer has expired. */
  readonly undoTurn: () => Promise<void>;
  /** Put one action of the last turn back, by its receipt's replay identity. */
  readonly undoAction: (idempotencyKey: string) => Promise<void>;
  /** What the reader said not to ask about again, each with its own name. */
  readonly alwaysAllowed: readonly AssistantAllowance[];
  /** Ask about one of them again from now on. */
  readonly revokeAlwaysAllow: (capability: string) => void;
  /** The suggestions this table can run right now, re-checked when the inputs change. */
  readonly suggestions: readonly AssistantSuggestion[];
  /** Send a suggestion's prompt as if the reader had typed it. */
  readonly runSuggestion: (id: string) => Promise<void>;
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
  /** The last failure, cleared by the next successful turn. */
  readonly error: string | undefined;
  /**
   * The machine code behind `error`, when a turn ended with work pending,
   * its request failed (`request-failed`) or its undo was refused
   * (`undo-failed`). A surface with labels turns it into a sentence for the
   * reader; the message beside it is written for whoever is debugging the turn.
   */
  readonly errorCode: string | undefined;
}
