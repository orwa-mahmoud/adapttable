/**
 * `@adapttable/ai-react` — the conversation lifecycle, without a UI.
 *
 * This entry owns state and nothing else: no markup, no launcher, no
 * provider client. A host renders its own panel from what the hook returns,
 * and the shipped widget is written against these same public values — which
 * is the only way to be sure it is not required.
 *
 * The rules that shape it:
 *
 * - **One send at a time**, reserved before any await. Two sends racing would
 *   interleave two turns' actions against one table.
 * - **A draft survives failure.** Losing what someone typed because a
 *   backend was down is worse than the outage.
 * - **A cancelled send is not a cancelled action.** Aborting before the
 *   transport answers is clean; aborting after actions began is reported for
 *   what it is, and nothing is retried — a mutation whose outcome is unknown
 *   is never sent twice.
 * - **A late reply is dropped.** A turn that was stopped, or that belonged
 *   to a previous table, never writes into the transcript.
 */
"use client";

import {
  createTableAssistant,
  tableAssistantFields,
  tableAssistantInputs,
  type TableAssistantOptions,
  type TableAssistantState,
} from "@adapttable/ai/assistant";
import {
  AGENT_ALWAYS_ALLOW_STATE,
  AGENT_APPROVAL_STATE,
  AGENT_PROGRESS_STATE,
  AGENT_VIEW_STATE,
  type AgentApprovalPending,
  useFeatureState,
} from "@adapttable/react/adapter";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { sessionBehind } from "./publishedSession";

// The hook's own options and state name these, so the entry that publishes
// the hook publishes them too — a consumer typing a variable from it should
// not have to reach into another entry point for the pieces.
export type {
  ApprovalPolicy,
  AssistantReceiptStatus,
  AssistantReceiptSubject,
  CommitPolicy,
  RowAddressScope,
  WritePolicy,
} from "@adapttable/ai";
export type {
  AssistantInterruption,
  AssistantMessage,
  AssistantResumeHandle,
  AssistantStatus,
  AssistantTransport,
} from "@adapttable/ai";
export type { TableAssistantOptions, TableAssistantState };
export type {
  AssistantExchange,
  AssistantQuestion,
  AssistantReceipt,
  AssistantTransportReply,
  AssistantTurnStatus,
} from "@adapttable/ai";
export type { AssistantUndoOffer } from "@adapttable/ai";

/**
 * Run a table assistant.
 *
 * A thin subscriber to the neutral controller in `@adapttable/ai/assistant`:
 * React supplies the external-store mechanism, the live inputs and the
 * controlled presentation state, and owns none of the lifecycle.
 *
 * @param options - Session, transport and presentation.
 * @returns Everything a panel needs, and nothing about how it looks.
 *
 * @public
 */
export function useTableAssistant(
  options: TableAssistantOptions
): TableAssistantState {
  const { onOpenChange } = options;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  // The live approval, so a host wires the panel with one prop rather than
  // reaching for feature state itself.
  const approval = useFeatureState(AGENT_APPROVAL_STATE);
  // What the reader has waved through, published by the binding whether or
  // not an approval is open.
  const alwaysAllow = useFeatureState(AGENT_ALWAYS_ALLOW_STATE);
  // The table's own live view, published by `tableAgent`. A host that drives
  // the panel from state of its own passes `contextInputs` and this is unused.
  const viewState = useFeatureState(AGENT_VIEW_STATE);
  // How far a running capability has got, for the same reason: a panel inside
  // the table needs no host wiring to say what the work is doing.
  const progress = useFeatureState(AGENT_PROGRESS_STATE);

  // Created once, inert until the mount effect connects it. Constructing a
  // store during render must not open a connection — a render can be thrown
  // away, and Strict Mode throws the first one away on purpose.
  const mountRef = useRef<{ superseded: boolean } | null>(null);
  const inputs = tableAssistantInputs(
    { ...options, session: sessionBehind(options.session) },
    { approval, alwaysAllow, viewState, progress }
  );
  const [store] = useState(() => createTableAssistant(inputs));

  // Live inputs, every render. The store decides what a change means: a new
  // session resets the conversation, a new transport key reconnects, and an
  // updated catalog or a newly arrived approval does neither.
  useEffect(() => {
    store.update(inputs);
  });

  useEffect(() => {
    const mount = { superseded: false };
    if (mountRef.current) mountRef.current.superseded = true;
    mountRef.current = mount;
    store.connect();
    return () => {
      // React may replay this effect without rendering a replacement store.
      // Release the connection, retaining the inert controller for that next
      // setup. This also hands durable work to the host before unmounting.
      // useSyncExternalStore removes its own subscription on cleanup.
      store.disconnect();
      queueMicrotask(() => {
        if (!mount.superseded) store.dispose();
      });
    };
  }, [store]);

  const state = useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  );

  const open = options.open ?? uncontrolledOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (options.open === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [options.open, onOpenChange]
  );

  return {
    ...tableAssistantFields(state, store),
    approval: approval ?? (state.approval as AgentApprovalPending | null),
    open,
    setOpen,
  };
}
