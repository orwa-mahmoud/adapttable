/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import "./assistant/assistant.css";

import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  type KitAssistantEntry,
} from "@adapttable/vue/adapter";

import {
  vuesticApprovalControls,
  vuesticAssistantControls,
} from "./assistant/controls";

const entry = /* @__PURE__ */ createKitAssistantEntry({
  tableAssistantName: "VuesticTableAssistant",
  agentApprovalName: "VuesticAgentApproval",
  defaultAccent: "var(--adapttable-vuestic-ui-primary)",
  assistantSlots: vuesticAssistantControls,
  approvalSlots: vuesticApprovalControls,
});

export const TableAssistant: KitAssistantEntry["TableAssistant"] =
  entry.TableAssistant;
export const AgentApproval: KitAssistantEntry["AgentApproval"] =
  entry.AgentApproval;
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
