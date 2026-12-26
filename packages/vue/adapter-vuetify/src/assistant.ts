/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import "./assistant/assistant.css";

import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  type KitAssistantEntry,
  withAssistantLocaleLabels,
} from "@adapttable/vue/adapter";

import {
  vuetifyApprovalControls,
  vuetifyAssistantControls,
} from "./assistant/controls";

const entry = createKitAssistantEntry({
  tableAssistantName: "VuetifyTableAssistant",
  agentApprovalName: "VuetifyAgentApproval",
  defaultAccent: "rgb(var(--v-theme-primary))",
  assistantSlots: vuetifyAssistantControls,
  approvalSlots: vuetifyApprovalControls,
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
