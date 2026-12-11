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
export { CAPABILITY_KEYS } from "./keys";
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
