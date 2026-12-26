/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  withAssistantLocaleLabels,
  type KitAssistantEntry,
} from "@adapttable/vue/adapter";
import { ConfigProvider } from "reka-ui";
import { h } from "vue";

import {
  shadcnApprovalControls,
  shadcnAssistantControls,
} from "./assistant/controls";

const entry = createKitAssistantEntry({
  tableAssistantName: "ShadcnTableAssistant",
  agentApprovalName: "ShadcnAgentApproval",
  defaultAccent: "var(--primary)",
  assistantSlots: shadcnAssistantControls,
  approvalSlots: shadcnApprovalControls,
  wrapTableChrome: (props, chrome) => () =>
    h(ConfigProvider, { dir: props.dir }, { default: chrome }),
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
