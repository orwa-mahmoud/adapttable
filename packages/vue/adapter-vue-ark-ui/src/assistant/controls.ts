import {
  type ApprovalReviewSlots,
  assistantButtonStyle,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { FieldTextarea } from "@ark-ui/vue";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkSelect } from "../controls/select";
import { ArkExamplesMenu } from "./ExamplesMenu";
import { ArkAssistantSheet } from "./Sheet";

export const arkAssistantControls: TableAssistantSlots = {
  Button: (props) =>
    arkButton(
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        "aria-expanded": props.expanded,
        style: assistantButtonStyle(props.part),
        title: props.tooltip,
        class: props.className,
        disabled: props.disabled,
        onClick: props.onClick,
      },
      [
        props.icon,
        props.iconOnly && props.icon ? null : (props.children ?? props.label),
      ]
    ),
  Composer: (props) =>
    h(FieldTextarea, {
      "data-adapttable-part": props.part,
      "aria-label": props.label,
      placeholder: props.placeholder,
      class: [
        "adapttable-ark-ui-input",
        "adapttable-ark-ui-assistant-input",
        props.className,
      ],
      modelValue: props.value,
      disabled: props.disabled,
      rows: 1,
      onInput: (event: Event) => {
        const target = event.currentTarget;
        if (target instanceof HTMLTextAreaElement) {
          props.onChange(target.value);
          target.value = props.value;
        }
      },
      onKeydown: props.onKeyDown,
    }),
  Badge: (props) =>
    h(
      "span",
      {
        "data-adapttable-part": props.part,
        "data-tone": props.tone,
        class: ["adapttable-ark-ui-assistant-badge", props.className],
      },
      props.label
    ),
  Panel: (props) =>
    h(
      "section",
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: [
          "adapttable-ark-ui-surface",
          "adapttable-ark-ui-assistant-panel",
          props.className,
        ],
      },
      [props.children]
    ),
  Window: (props) =>
    h(
      "section",
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: [
          "adapttable-ark-ui-surface",
          "adapttable-ark-ui-assistant-window",
          props.className,
        ],
        style: props.style,
      },
      [props.children]
    ),
  Sheet: (props) => h(ArkAssistantSheet, { ...props, key: props.part }),
  Menu: (props) => h(ArkExamplesMenu, props),
  LanguageChip: (props) =>
    arkSelect({
      attrs: {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: props.className,
        disabled: props.disabled,
      },
      value: props.value,
      options: props.options,
      onChange: props.onChange,
    }),
};
export const arkApprovalControls: ApprovalReviewSlots = {
  Approve: arkAssistantControls.Button,
  Reject: arkAssistantControls.Button,
  Action: arkAssistantControls.Button,
  List: (props) =>
    h(
      "ul",
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: ["adapttable-ark-ui-approval-list", props.className],
      },
      [props.children]
    ),
};
