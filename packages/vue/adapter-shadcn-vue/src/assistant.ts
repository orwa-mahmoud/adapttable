/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import type { StaticTableFeature } from "@adapttable/vue";
import {
  createKitAssistantEntry,
  type AgentApprovalProps,
  type TableAssistantProps,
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

export const TableAssistant = entry.TableAssistant;
export const AgentApproval = entry.AgentApproval;
export const tableAssistant = (): StaticTableFeature => entry.tableAssistant();
export const agentApproval = (): StaticTableFeature => entry.agentApproval();
export type {
  AgentApprovalProps,
  TableAssistantProps,
} from "@adapttable/vue/adapter";
