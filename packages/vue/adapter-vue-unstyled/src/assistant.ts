/** Optional native assistant and approval surfaces; no AI runtime is imported. */
import { type StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  type KitAssistantEntry,
} from "@adapttable/vue/adapter";

import {
  nativeApprovalSlots,
  nativeAssistantSlots,
} from "./assistant/nativeSlots";
export type {
  ActionApprovalPolicy,
  AgentApprovalDecision,
  AgentApprovalOperation,
  AgentApprovalPending,
  AgentApprovalProposal,
  AgentApprovalProps,
  ApprovalPresentation,
  TableAssistantProps,
  TableLabels,
} from "@adapttable/vue/adapter";

const entry = /* @__PURE__ */ createKitAssistantEntry({
  tableAssistantName: "TableAssistant",
  agentApprovalName: "AgentApproval",
  assistantSlots: nativeAssistantSlots,
  approvalSlots: nativeApprovalSlots,
});

/** @public */
export const TableAssistant: KitAssistantEntry["TableAssistant"] =
  entry.TableAssistant;
/** @public */
export const AgentApproval: KitAssistantEntry["AgentApproval"] =
  entry.AgentApproval;
/** @public */
export const tableAssistant = (): StaticTableFeature => entry.tableAssistant();
/** @public */
export const agentApproval = (): StaticTableFeature => entry.agentApproval();
