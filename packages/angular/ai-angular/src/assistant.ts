/** The Angular conversation store. The neutral controller owns its lifecycle. */
import {
  createTableAssistant,
  tableAssistantFields,
  tableAssistantInputs,
  type TableAssistantOptions,
  type TableAssistantState,
} from "@adapttable/ai/assistant";
import {
  fromStore,
  injectFeatureState,
  type MaybeSignal,
  readMaybe,
} from "@adapttable/angular";
import {
  AGENT_ALWAYS_ALLOW_STATE,
  AGENT_APPROVAL_STATE,
  AGENT_PROGRESS_STATE,
  AGENT_VIEW_STATE,
  type AgentApprovalPending,
} from "@adapttable/angular/adapter";
import { isPlatformBrowser } from "@angular/common";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  PLATFORM_ID,
  type Signal,
  signal,
  untracked,
} from "@angular/core";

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
 * Angular supplies the signal subscription, the live inputs and the
 * controlled presentation state, and owns none of the lifecycle. A server
 * render shows the conversation and connects to nothing.
 *
 * @param options - Session, transport and presentation.
 * @returns Everything a panel needs, and nothing about how it looks.
 *
 * @public
 */
export function injectTableAssistant(
  options: MaybeSignal<TableAssistantOptions>
): Signal<TableAssistantState> {
  assertInInjectionContext(injectTableAssistant);
  const destroyRef = inject(DestroyRef);
  const approval = injectFeatureState(AGENT_APPROVAL_STATE);
  const alwaysAllow = injectFeatureState(AGENT_ALWAYS_ALLOW_STATE);
  const viewState = injectFeatureState(AGENT_VIEW_STATE);
  const progress = injectFeatureState(AGENT_PROGRESS_STATE);
  const inputs = () =>
    tableAssistantInputs(readMaybe(options), {
      approval: approval(),
      alwaysAllow: alwaysAllow(),
      viewState: viewState(),
      progress: progress(),
    });
  const store = createTableAssistant(inputs());
  const snapshot = fromStore({
    getSnapshot: store.getState,
    subscribe: store.subscribe,
  });
  const uncontrolledOpen = signal(false);
  const setOpen = (next: boolean) => {
    const current = readMaybe(options);
    if (current.open === undefined) uncontrolledOpen.set(next);
    current.onOpenChange?.(next);
  };
  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    let connected = false;
    effect(() => {
      const next = inputs();
      untracked(() => {
        store.update(next);
        if (!connected) {
          connected = true;
          store.connect();
        }
      });
    });
  }
  destroyRef.onDestroy(() => {
    // A turn in flight is released, not cancelled: work the transport named
    // goes to `onDetach` and its backend is left running, and a turn with
    // nothing to rejoin ends.
    if (store.getState().busy) store.disconnect();
    store.dispose();
  });
  return computed(() => {
    const state = snapshot();
    return {
      ...tableAssistantFields(state, store),
      approval: approval() ?? (state.approval as AgentApprovalPending | null),
      open: readMaybe(options).open ?? uncontrolledOpen(),
      setOpen,
    };
  });
}
