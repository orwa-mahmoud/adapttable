/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  withAssistantLocaleLabels,
  type KitAssistantEntry,
} from "@adapttable/vue/adapter";

import {
  rekaApprovalControls,
  rekaAssistantControls,
} from "./assistant/controls";

const entry = createKitAssistantEntry({
  tableAssistantName: "RekaTableAssistant",
  agentApprovalName: "RekaAgentApproval",
  defaultAccent: "var(--at-reka-accent, #6d28d9)",
  assistantSlots: rekaAssistantControls,
  approvalSlots: rekaApprovalControls,
});

export const TableAssistant: KitAssistantEntry["TableAssistant"] =
  entry.TableAssistant;
export const AgentApproval: KitAssistantEntry["AgentApproval"] =
  entry.AgentApproval;
export const tableAssistant = (): StaticTableFeature =>
  withAssistantLocaleLabels(entry.tableAssistant());
export const agentApproval = (): StaticTableFeature =>
  withAssistantLocaleLabels(entry.agentApproval());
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
