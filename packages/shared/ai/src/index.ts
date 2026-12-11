/**
 * `@adapttable/ai` — provider-neutral capability discovery for a live table.
 *
 * The root entry imports no React and no model SDK. Compose
 * `tableAgent` from `@adapttable/ai-react` when a table should publish
 * a manifest. `@adapttable/core`, every adapter root, and
 * `@adapttable/server` stay out of this graph.
 *
 * @packageDocumentation
 */
export { TABLE_AGENT_STATE } from "./agentStateKey";
export {
  type AggregationInputs,
  type AggregationState,
} from "./aggregationCommands";
export {
  type ResolvedApproval,
  type SharedApproval,
} from "./approvalConfig";
export {
  type AlwaysAllowInput,
  ApprovalAlwaysAllowError,
  type ApprovalMemory,
  type ApprovalTransaction,
  createApprovalMemory,
  type PendingApproval,
} from "./approvalTransaction";
export {
  type AssistantBindingOptions,
  type AssistantTableState,
  type AssistantUndoView,
  assistantUndoView,
  type TableAssistantFields,
  tableAssistantFields,
  tableAssistantInputs,
} from "./assistantBinding";
export {
  type AssistantAction,
  type AssistantAnswer,
  type AssistantAudio,
  type AssistantConversation,
  type AssistantExchange,
  type AssistantOutcome,
  type AssistantOutcomeStatus,
  type AssistantPlanner,
  type AssistantProposal,
  type AssistantQuestion,
  type AssistantQuestionOption,
  type AssistantRequest,
  type AssistantResumeHandle,
  type AssistantResumeInput,
  type AssistantSendInput,
  type AssistantSuggestion,
  type AssistantTransport,
  type AssistantTransportReply,
  type AssistantTurn,
  type AssistantTurnInput,
  type AssistantUnresolved,
  type CapabilityPresentation,
} from "./assistantContracts";
export {
  type AssistantReceipt,
  type AssistantReceiptStatus,
  type AssistantReceiptSubject,
  type AssistantReceiptTerm,
  type AssistantTurnStatus,
  receiptFromResult,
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
export { subjectFor } from "./assistantSubjects";
export {
  type AssistantUndo,
  type UndoBlock,
  type UndoCall,
} from "./assistantUndo";
export {
  type AlwaysAllowedState,
  type ProposalResolver,
  type TableAgentBridge,
} from "./binding";
export {
  type DeclaredTableActions,
  type TableActionSource,
} from "./capabilities/actions";
export {
  type AgentContext,
  type AgentContextContract,
  type AgentContextInputs,
  type AgentContextOptions,
  type AgentContextProfile,
  type AgentContextSelection,
  type AgentContextView,
  buildAgentContext,
  ContextBudgetError,
  type ContextCapability,
  type ContextColumn,
  ContextIncludeError,
  contractVersion,
} from "./context";
export {
  discover,
  type DiscoveryRequest,
  type DiscoveryResult,
  type DiscoverySource,
} from "./discovery";
export {
  createDiscoveryCache,
  type DiscoveryCache,
} from "./discoveryCache";
export {
  type FilterCatalogColumnPatch,
} from "./filterCatalog";
export {
  AgentStreamError,
  type AgentStreamEvent,
  type AgentStreamEventKind,
} from "./httpStream";
export {
  AGENT_SCHEMA_VERSION,
  type ApprovalPolicy,
  type CapabilityKey,
  type CommitPolicy,
  type RowAddressScope,
  type WritePolicy,
} from "./keys";
export {
  type LiveObservationOptions,
  type NeutralQueryOverlay,
  revisionToken,
  type TableAgentColumnPatch,
} from "./liveTable";
export {
  buildManifest,
} from "./manifest";
export {
  agentObservation,
  type ObservationInputs,
  type ObservedPolicy,
  type ObservedView,
  type RuntimeOperations,
} from "./observation";
export {
  type AgentPagination,
  type PaginationInput,
} from "./pagination";
export { createAgentSession, type CreateAgentSessionOptions } from "./session";
export {
  createTableAgentController,
  type TableAgentController,
  type TableAgentControllerInputs,
  type TableAgentControllerOptions,
  type TableAgentState,
  type TableAgentViewReader,
  type TableAgentWebMcpOptions,
} from "./tableAgentController";
export {
  type LiveSessionInputs,
  type RevisionCounter,
  sampledColumns,
  type TableAgentRuntimeOptions,
} from "./tableAgentRuntime";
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
  AgentPolicy,
  AgentProgress,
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
export {
  createSpeechInput,
  createSpeechSession,
  readRememberedLanguage,
  rememberLanguage,
  SPEECH_UNSUPPORTED,
  type SpeechClip,
  type SpeechInput,
  type SpeechInputOptions,
  speechLanguages,
  type SpeechMode,
  type SpeechSession,
  speechSessionKey,
  type SpeechSessionOptions,
  type SpeechSessionView,
  type SpeechState,
  type SpeechStatus,
  type VoiceOptions,
} from "./voice";
export {
  type ModelContextLike,
  registerWebMcpTools,
  type WebMcpAnnotations,
  type WebMcpContent,
  type WebMcpOptions,
  type WebMcpRegistration,
  type WebMcpResult,
  type WebMcpTool,
} from "./webmcp";
// Named by signatures this entry already exports: a selection says why a guide
// was deferred, and the HTTP helpers return the reply shape.
export type { DeferralKind, DeferralReason } from "./contextSelection";
export type {
  AgentHttpPinAck,
  AgentHttpResponse,
  AgentHttpToolCall,
  PinStatus,
} from "./http";
