/**
 * The agent session's machinery: transactions, approvals, undo plans,
 * receipts, view stamps and stream parsing, as the `@adapttable/ai` entries
 * and the AI bindings compose them. Internal: these names may change in any
 * minor release; an application builds on `@adapttable/ai` and its feature
 * entries.
 *
 * @packageDocumentation
 */
export { aggregationsFor, applyAggregations } from "./aggregationCommands";
export { resolveApproval, sharedApproval } from "./approvalConfig";
export {
  assertAlwaysAllow,
  closeTransaction,
  mayAlwaysAllow,
  openTransaction,
  recordDecision,
  settleDecisions,
} from "./approvalTransaction";
export {
  assertUniqueSuggestions,
  eligibleSuggestions,
} from "./assistantContracts";
export { receiptsFromResults, turnStatus } from "./assistantReceipts";
export { isUndoBlock, planUndo, runUndo, undoBlocked } from "./assistantUndo";
export { contractFingerprint, displayProposals } from "./binding";
export {
  tableActionCapabilities,
  tableActionSignature,
} from "./capabilities/actions";
export { openAiToolNameMap } from "./capabilities/toolNames";
export { DEFAULT_COMPACT_TOKENS, rowProvenance } from "./context";
export { familyOf, MAX_FAMILY_GUIDES } from "./discovery";
export { DEFAULT_CACHE_GUIDES, DEFAULT_CACHE_VERSIONS } from "./discoveryCache";
export { agentFiltersFromDefs } from "./filterCatalog";
export { guideOf, summaryOf } from "./guides";
export {
  createStreamReply,
  MAX_STREAM_EVENTS,
  parseStreamRecord,
  splitRecords,
} from "./httpStream";
export {
  agentColumnsFromNeutral,
  monotonicRevision,
  observationFromNeutral,
  readRowsFromNeutral,
  resolveRowFromNeutral,
} from "./liveTable";
export { enabledKeys } from "./manifest";
export { agentPagination, pageRefusal, pageSizeRefusal } from "./pagination";
export {
  alwaysAllowFor,
  bindLiveSession,
  capabilityKind,
  createRevisionCounter,
  exclusionKey,
  perItemRefusal,
  readerResolver,
  viewInputsFromRuntime,
  viewRevisionStamp,
} from "./tableAgentRuntime";
export { validateSchema } from "./validate";

/** The application types this entry's signatures name, so one import reaches both. */
export type {
  AGENT_SCHEMA_VERSION,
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
  AgentContextContract,
  AgentContextInputs,
  AgentContextView,
  AgentFilter,
  AgentFilterOption,
  AgentHttpPinAck,
  AgentHttpResponse,
  AgentHttpToolCall,
  AgentLimits,
  AgentManifest,
  AgentManifestAggregation,
  AgentObservation,
  AgentPagination,
  AgentPolicy,
  AgentRowAddressing,
  AgentSession,
  AgentStreamEvent,
  AgentStreamEventKind,
  AggregationInputs,
  AggregationState,
  AlwaysAllowInput,
  ApprovalPolicy,
  ApprovalResult,
  ApprovalSubject,
  ApprovalTransaction,
  AssistantQuestion,
  AssistantQuestionOption,
  AssistantReceipt,
  AssistantReceiptStatus,
  AssistantReceiptSubject,
  AssistantReceiptTerm,
  AssistantSuggestion,
  AssistantTurnStatus,
  AssistantUndo,
  CAPABILITY_KEYS,
  CapabilityFamily,
  CapabilityGuide,
  CapabilityKey,
  CapabilityPartial,
  CapabilityPlan,
  CapabilityPresentation,
  CapabilityProgress,
  CapabilityStaging,
  CatalogEntry,
  CommitPolicy,
  ContextCapability,
  ContextColumn,
  DeclaredTableActions,
  ExecuteError,
  ExecuteResult,
  FilterCatalogColumnPatch,
  JsonSchema,
  LiveObservationOptions,
  LiveSessionInputs,
  NeutralQueryOverlay,
  PaginationInput,
  PendingApproval,
  PinStatus,
  ProposalResolver,
  ResolvedApproval,
  ResolvedRow,
  RevisionCounter,
  RowAddressScope,
  RowKeyRef,
  RowPositionRef,
  RowProvenanceEnvelope,
  RowReadQuery,
  RowRef,
  RowWindow,
  RowWindowRow,
  SharedApproval,
  TableActionSource,
  TableAgentColumnPatch,
  TableAgentRuntimeOptions,
  UndoBlock,
  UndoCall,
  WritePolicy,
  WriteProposal,
} from "./index";
