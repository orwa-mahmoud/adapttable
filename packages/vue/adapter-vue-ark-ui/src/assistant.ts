/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import type { StaticTableFeature } from "@adapttable/vue";
import { createKitAssistantEntry } from "@adapttable/vue/adapter";

import {
  arkApprovalControls,
  arkAssistantControls,
} from "./assistant/controls";

const entry = createKitAssistantEntry({
  tableAssistantName: "ArkTableAssistant",
  agentApprovalName: "ArkAgentApproval",
  defaultAccent: "var(--adapttable-ark-ui-accent, #6d28d9)",
  assistantSlots: arkAssistantControls,
  approvalSlots: arkApprovalControls,
});

export const TableAssistant = entry.TableAssistant;
export const AgentApproval = entry.AgentApproval;
export const tableAssistant = (): StaticTableFeature => entry.tableAssistant();
export const agentApproval = (): StaticTableFeature => entry.agentApproval();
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
