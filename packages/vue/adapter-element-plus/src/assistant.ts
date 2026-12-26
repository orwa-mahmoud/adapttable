/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import "./assistant/assistant.css";

import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  withAssistantLocaleLabels,
  type KitAssistantEntry,
} from "@adapttable/vue/adapter";

import {
  elementApprovalControls,
  elementAssistantControls,
} from "./assistant/controls";

const entry = /* @__PURE__ */ createKitAssistantEntry({
  tableAssistantName: "ElementTableAssistant",
  agentApprovalName: "ElementAgentApproval",
  defaultAccent: "var(--el-color-primary)",
  assistantSlots: elementAssistantControls,
  approvalSlots: elementApprovalControls,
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
