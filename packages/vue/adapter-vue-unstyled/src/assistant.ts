/** Optional native assistant and approval surfaces; no AI runtime is imported. */
import { type StaticTableFeature } from "@adapttable/vue";
import { createKitAssistantEntry } from "@adapttable/vue/adapter";

import {
  nativeApprovalSlots,
  nativeAssistantSlots,
} from "./assistant/nativeSlots";
export type {
  AgentApprovalProps,
  TableAssistantProps,
} from "@adapttable/vue/adapter";

const entry = /* @__PURE__ */ createKitAssistantEntry({
  tableAssistantName: "TableAssistant",
  agentApprovalName: "AgentApproval",
  assistantSlots: nativeAssistantSlots,
  approvalSlots: nativeApprovalSlots,
});

/** @public */
export const TableAssistant = entry.TableAssistant;
/** @public */
export const AgentApproval = entry.AgentApproval;
/** @public */
export const tableAssistant = (): StaticTableFeature => entry.tableAssistant();
/** @public */
export const agentApproval = (): StaticTableFeature => entry.agentApproval();
