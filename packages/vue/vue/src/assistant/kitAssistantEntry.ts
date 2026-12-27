/** Shared defineComponent wiring for kit-specific assistant presentation. */
import type { StaticTableFeature } from "@adapttable/vue";
import {
  AgentApprovalChrome,
  type AgentApprovalProps,
  type ApprovalReviewSlots,
  createAdapterAgentApprovalFeature,
  createAdapterTableAssistantFeature,
  TableAssistantChrome,
  type TableAssistantProps,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import {
  defineComponent,
  type DefineSetupFnComponent,
  h,
  type PropType,
  type VNodeChild,
} from "vue";

/** Props every kit assistant chrome component declares. @public */
export const TABLE_ASSISTANT_ENTRY_PROPS = {
  assistant: { type: Object as PropType<TableAssistantProps["assistant"]> },
  speech: { type: Object as PropType<TableAssistantProps["speech"]> },
  open: {
    type: Boolean as PropType<TableAssistantProps["open"]>,
    default: undefined,
  },
  onOpenChange: {
    type: Function as PropType<TableAssistantProps["onOpenChange"]>,
  },
  presentation: {
    type: String as PropType<TableAssistantProps["presentation"]>,
  },
  labels: { type: Object as PropType<TableAssistantProps["labels"]> },
  accent: { type: String as PropType<TableAssistantProps["accent"]> },
  receipts: {
    type: Boolean as PropType<TableAssistantProps["receipts"]>,
    default: undefined,
  },
  className: { type: String as PropType<TableAssistantProps["className"]> },
  launcher: {
    type: Boolean as PropType<TableAssistantProps["launcher"]>,
    default: undefined,
  },
  onSettings: {
    type: Function as PropType<TableAssistantProps["onSettings"]>,
  },
  boundary: {
    type: [String, Object] as PropType<TableAssistantProps["boundary"]>,
  },
  note: { type: String as PropType<TableAssistantProps["note"]> },
  greeting: { type: String as PropType<TableAssistantProps["greeting"]> },
  avatars: { type: Object as PropType<TableAssistantProps["avatars"]> },
  messageAction: {
    type: Function as PropType<TableAssistantProps["messageAction"]>,
  },
  approval: { type: Object as PropType<TableAssistantProps["approval"]> },
  dir: { type: String as PropType<TableAssistantProps["dir"]> },
} as const;

/** Props every kit agent-approval chrome component declares. @public */
export const AGENT_APPROVAL_ENTRY_PROPS = {
  pending: { type: Object as PropType<AgentApprovalProps["pending"]> },
  labels: { type: Object as PropType<AgentApprovalProps["labels"]> },
  className: { type: String as PropType<AgentApprovalProps["className"]> },
  buttonClassName: {
    type: String as PropType<AgentApprovalProps["buttonClassName"]>,
  },
} as const;

export interface KitAssistantEntryOptions {
  tableAssistantName: string;
  agentApprovalName: string;
  /** The accent where the app names none; without it the text colour is used. */
  defaultAccent?: string;
  assistantSlots: TableAssistantSlots;
  approvalSlots: ApprovalReviewSlots;
  wrapTableChrome?: (
    props: TableAssistantProps,
    chrome: () => VNodeChild
  ) => () => VNodeChild;
}

/**
 * A kit's assistant components and features.
 *
 * @public
 */
export interface KitAssistantEntry {
  /** The assistant's panel, window or drawer. */
  readonly TableAssistant: DefineSetupFnComponent<TableAssistantProps>;
  /** The review of what an agent proposes. */
  readonly AgentApproval: DefineSetupFnComponent<AgentApprovalProps>;
  /** Compose the assistant into a table. */
  tableAssistant(): StaticTableFeature;
  /** Compose the review into a table. */
  agentApproval(): StaticTableFeature;
}

/** Kit chrome components and feature factories with one shared prop definition. @public */
export function createKitAssistantEntry({
  tableAssistantName,
  agentApprovalName,
  defaultAccent,
  assistantSlots,
  approvalSlots,
  wrapTableChrome,
}: KitAssistantEntryOptions): KitAssistantEntry {
  const TableAssistant = defineComponent(
    (props: TableAssistantProps) => {
      const renderChrome = () =>
        h(TableAssistantChrome, {
          ...props,
          accent: props.accent ?? defaultAccent,
          slots: assistantSlots,
        });
      return wrapTableChrome
        ? () => wrapTableChrome(props, renderChrome)()
        : renderChrome;
    },
    {
      name: tableAssistantName,
      props: TABLE_ASSISTANT_ENTRY_PROPS,
    }
  );
  const AgentApproval = defineComponent(
    (props: AgentApprovalProps) => () =>
      h(AgentApprovalChrome, { ...props, slots: approvalSlots }),
    {
      name: agentApprovalName,
      props: AGENT_APPROVAL_ENTRY_PROPS,
    }
  );
  return {
    TableAssistant,
    AgentApproval,
    tableAssistant(): StaticTableFeature {
      return createAdapterTableAssistantFeature((props) =>
        h(TableAssistant, props)
      );
    },
    agentApproval(): StaticTableFeature {
      return createAdapterAgentApprovalFeature((props) =>
        h(AgentApproval, props)
      );
    },
  };
}
