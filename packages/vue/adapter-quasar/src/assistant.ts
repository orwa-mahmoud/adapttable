/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import "./assistant/assistant.css";

import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  type KitAssistantEntry,
  withAssistantLocaleLabels,
} from "@adapttable/vue/adapter";

import {
  quasarApprovalControls,
  quasarAssistantControls,
} from "./assistant/controls";

const entry = /* @__PURE__ */ createKitAssistantEntry({
  tableAssistantName: "QuasarTableAssistant",
  agentApprovalName: "QuasarAgentApproval",
  defaultAccent: "var(--q-primary)",
  assistantSlots: quasarAssistantControls,
  approvalSlots: quasarApprovalControls,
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
