import {
  type ApprovalReviewSlots,
  assistantButtonStyle,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaChip } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { withVuesticHint } from "../controls/hint";
import VuesticInput from "../controls/VuesticInput.vue";
import VuesticSelect from "../controls/VuesticSelect.vue";
import { VuesticCard } from "../presentation/VuesticCard";
import { VuesticExamplesMenu } from "./ExamplesMenu";
import { VuesticAssistantSheet } from "./Sheet";

/** Vuestic UI's own colour presets for the assistant's status tones. */
const CHIP_COLOR = {
  neutral: "secondary",
  busy: "info",
  warning: "warning",
  danger: "danger",
} as const;

export const vuesticAssistantControls: TableAssistantSlots = {
  Button: (props) =>
    withVuesticHint(
      { text: props.tooltip, name: props.label, disabled: props.disabled },
      (hint) =>
        vuesticButton(
          {
            ...hint,
            type: "button",
            "data-adapttable-part": props.part,
            "aria-label": props.label,
            "aria-expanded": props.expanded,
            style: assistantButtonStyle(props.part),
            class: [
              props.iconOnly && props.icon
                ? "adapttable-vuestic-ui-icon-button"
                : undefined,
              props.className,
            ],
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
    h(VuesticInput, {
      type: "textarea",
      rows: 1,
      value: props.value,
      disabled: props.disabled,
      "data-adapttable-part": props.part,
      "aria-label": props.label,
      placeholder: props.placeholder,
      class: ["adapttable-vuestic-ui-assistant-input", props.className],
      onChange: props.onChange,
      onKeydown: props.onKeyDown,
    }),
  Badge: (props) =>
    h(
      VaChip,
      {
        "data-adapttable-part": props.part,
        "data-tone": props.tone,
        color: CHIP_COLOR[props.tone],
        size: "small",
        outline: true,
        // Vuestic UI's tone colours are too light for small text on the
        // surface; the outline keeps the tone and the label keeps the
        // surface's text colour.
        style: { color: "inherit" },
        class: props.className,
      },
      { default: () => props.label }
    ),
  Panel: (props) =>
    h(
      VuesticCard,
      {
        attrs: {
          role: "region",
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: ["adapttable-vuestic-ui-assistant-panel", props.className],
        },
      },
      { default: () => props.children }
    ),
  Window: (props) =>
    h(
      VuesticCard,
      {
        attrs: {
          role: "region",
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: ["adapttable-vuestic-ui-assistant-window", props.className],
          style: props.style,
        },
      },
      { default: () => props.children }
    ),
  Sheet: (props) => h(VuesticAssistantSheet, { ...props, key: props.part }),
  Menu: (props) => h(VuesticExamplesMenu, props),
  LanguageChip: (props) =>
    h(VuesticSelect, {
      "data-adapttable-part": props.part,
      "aria-label": props.label,
      class: props.className,
      disabled: props.disabled,
      value: props.value,
      options: props.options,
      onChange: props.onChange,
    }),
};

export const vuesticApprovalControls: ApprovalReviewSlots = {
  Approve: vuesticAssistantControls.Button,
  Reject: vuesticAssistantControls.Button,
  Action: vuesticAssistantControls.Button,
  List: (props) =>
    h(
      "ul",
      {
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        class: ["adapttable-vuestic-ui-approval-list", props.className],
      },
      [props.children]
    ),
};
