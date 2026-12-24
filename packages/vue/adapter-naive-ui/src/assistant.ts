/** Optional assistant presentation; all conversation and approval state stays in the binding. */
import "./assistant/assistant.css";

import type { StaticTableFeature } from "@adapttable/vue";
import {
  AGENT_APPROVAL_ENTRY_PROPS,
  AgentApprovalChrome,
  type AgentApprovalProps,
  createAdapterAgentApprovalFeature,
  createAdapterTableAssistantFeature,
  TABLE_ASSISTANT_ENTRY_PROPS,
  TableAssistantChrome,
  type TableAssistantProps,
  withAssistantLocaleLabels,
} from "@adapttable/vue/adapter";
import { useThemeVars } from "naive-ui";
import { defineComponent, h } from "vue";

import {
  naiveApprovalControls,
  naiveAssistantControls,
} from "./assistant/controls";

export const TableAssistant = defineComponent(
  (props: TableAssistantProps) => {
    const theme = useThemeVars();
    return () =>
      h(TableAssistantChrome, {
        ...props,
        accent: props.accent ?? theme.value.primaryColor,
        slots: naiveAssistantControls,
      });
  },
  {
    name: "NaiveTableAssistant",
    props: TABLE_ASSISTANT_ENTRY_PROPS,
  }
);
export const AgentApproval = defineComponent(
  (props: AgentApprovalProps) => () =>
    h(AgentApprovalChrome, { ...props, slots: naiveApprovalControls }),
  {
    name: "NaiveAgentApproval",
    props: AGENT_APPROVAL_ENTRY_PROPS,
  }
);
export function tableAssistant(): StaticTableFeature {
  return withAssistantLocaleLabels(
    createAdapterTableAssistantFeature((props) => h(TableAssistant, props))
  );
}
export function agentApproval(): StaticTableFeature {
  return withAssistantLocaleLabels(
    createAdapterAgentApprovalFeature((props) => h(AgentApproval, props))
  );
}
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
