/**
 * Optional conversation controller — `@adapttable/ai/assistant`.
 *
 * A subpath because it is optional: a host that drives `session.execute` from
 * its own agent never loads any of this, and importing the session does not
 * pull a conversation state machine into the bundle.
 *
 * This is NOT `useTableAssistant`. That hook stays at `@adapttable/ai-react`
 * and is now a subscriber to this store — the same lifecycle, with React's
 * external-store mechanism in front of it. A framework without a binding of
 * its own drives this directly.
 *
 * @packageDocumentation
 */
export {
  type AssistantBindingOptions,
  type AssistantTableState,
  type AssistantUndoView,
  assistantUndoView,
  type TableAssistantFields,
  tableAssistantFields,
  tableAssistantInputs,
  type TableAssistantOptions,
  type TableAssistantState,
} from "./assistantBinding";
export type {
  AssistantAnswer,
  AssistantAudio,
  AssistantExchange,
  AssistantQuestion,
  AssistantQuestionOption,
  AssistantResumeHandle,
  AssistantResumeInput,
  AssistantSendInput,
  AssistantSuggestion,
  AssistantTransport,
  AssistantTransportReply,
  AssistantTurnInput,
  AssistantUnresolved,
} from "./assistantContracts";
export type {
  AssistantReceipt,
  AssistantReceiptStatus,
  AssistantReceiptSubject,
  AssistantReceiptTerm,
  AssistantTurnStatus,
} from "./assistantReceipts";
export {
  type AssistantAllowance,
  type AssistantInterruption,
  type AssistantMessage,
  type AssistantStatus,
  type AssistantUndoOffer,
  createTableAssistant,
  type TableAssistantInputs,
  type TableAssistantSnapshot,
  type TableAssistantStore,
} from "./assistantStore";
export {
  type AssistantUndo,
  isUndoBlock,
  planUndo,
  runUndo,
  type UndoBlock,
  undoBlocked,
  type UndoCall,
} from "./assistantUndo";
export type { AlwaysAllowedState } from "./binding";

// Named by the signatures above: a transport's reply carries an
// `ExecuteResult`, the store is built from a session and the context inputs it
// sends, and a receipt quotes the catalog. A caller that cannot name these
// cannot type a transport of its own.
export type { CapabilityPresentation } from "./assistantContracts";
export type { AgentContextInputs, AgentContextView } from "./context";
export type {
  ApprovalPolicy,
  CommitPolicy,
  RowAddressScope,
  WritePolicy,
} from "./keys";
export type {
  AgentAggregateOperation,
  AgentAggregationColumn,
  AgentAggregations,
  AgentAggregationsPatch,
  AgentApply,
  AgentCapabilityContext,
  AgentCapabilityDefinition,
  AgentCapabilityKind,
  AgentCellEdit,
  AgentColumn,
  AgentColumnAuthoring,
  AgentFilter,
  AgentFilterOption,
  AgentLimits,
  AgentManifest,
  AgentManifestAggregation,
  AgentObservation,
  AgentPagination,
  AgentPolicy,
  AgentRowAddressing,
  AgentSession,
  ApprovalOutcome,
  ApprovalResult,
  ApprovalSubject,
  CapabilityFamily,
  CapabilityGuide,
  CapabilityPartial,
  CapabilityPlan,
  CapabilityProgress,
  CapabilityStaging,
  CatalogEntry,
  ExecuteError,
  ExecuteResult,
  JsonSchema,
  ResolvedRow,
  RowKeyRef,
  RowPositionRef,
  RowProvenanceEnvelope,
  RowReadQuery,
  RowRef,
  RowWindow,
  RowWindowRow,
  WriteExecuteResult,
  WriteProposal,
  WriteRowResult,
} from "./types";
