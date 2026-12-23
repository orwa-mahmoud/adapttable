import {
  type ApprovalReviewSlots,
  assistantButtonStyle,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import { withBvnHint } from "../controls/hint";
import BvnInput from "../controls/BvnInput.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import { BvnCard } from "../presentation/BvnCard";
import { BvnExamplesMenu } from "./ExamplesMenu";
import { BvnAssistantSheet } from "./Sheet";

/** Bootstrap badge variants for the assistant's status tones. */
const BADGE_VARIANT = {
  neutral: "secondary",
  busy: "primary",
  warning: "warning",
  danger: "danger",
} as const;

export const bvnAssistantControls: TableAssistantSlots = {
  Button: (props) =>
    withBvnHint(
      { text: props.tooltip, name: props.label, disabled: props.disabled },
      (hint) =>
        bvnButton(
          {
            ...hint,
            type: "button",
            "data-adapttable-part": props.part,
            "aria-label": props.label,
            "aria-expanded": props.expanded,
            style: assistantButtonStyle(props.part),
            class: props.className,
            disabled: props.disabled,
            onClick: props.onClick,
          },
          [
            props.icon,
            props.iconOnly && props.icon
              ? null
              : (props.children ?? props.label),
          ]
        )
    ),
  Composer: (props) =>
    h(BvnInput, {
      type: "textarea",
      rows: 1,
      value: props.value,
      disabled: props.disabled,
      "data-adapttable-part": props.part,
      "aria-label": props.label,
      placeholder: props.placeholder,
      class: ["adapttable-bootstrap-vue-next-assistant-input", props.className],
      onChange: props.onChange,
      onKeydown: props.onKeyDown,
    }),
  Badge: (props) =>
    h(
      BBadge,
      {
        "data-adapttable-part": props.part,
        "data-tone": props.tone,
        variant: BADGE_VARIANT[props.tone],
        class: props.className,
      },
      { default: () => props.label }
    ),
  Panel: (props) =>
    h(
      BvnCard,
      {
        attrs: {
          role: "region",
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: [
            "adapttable-bootstrap-vue-next-assistant-panel",
            props.className,
          ],
        },
      },
      { default: () => props.children }
    ),
  Window: (props) =>
    h(
      BvnCard,
      {
        attrs: {
          role: "region",
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: [
            "adapttable-bootstrap-vue-next-assistant-window",
            props.className,
          ],
          style: props.style,
        },
      },
      { default: () => props.children }
    ),
  Sheet: (props) => h(BvnAssistantSheet, { ...props, key: props.part }),
  Menu: (props) => h(BvnExamplesMenu, props),
  LanguageChip: (props) =>
    h(BvnSelect, {
      "data-adapttable-part": props.part,
      "aria-label": props.label,
      class: props.className,
      disabled: props.disabled,
      value: props.value,
      options: props.options,
      onChange: props.onChange,
    }),
};

export const bvnApprovalControls: ApprovalReviewSlots = {
  Approve: bvnAssistantControls.Button,
  Reject: bvnAssistantControls.Button,
  Action: bvnAssistantControls.Button,
  List: (props) =>
    h(
      "ul",
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: ["adapttable-bootstrap-vue-next-approval-list", props.className],
      },
      [props.children]
    ),
};
