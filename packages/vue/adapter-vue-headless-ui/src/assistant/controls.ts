import {
  approvalKitControls,
  type ApprovalReviewSlots,
  assistantKitControls,
  composerInput,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { headlessButton } from "../controls/basic";
import { HeadlessPrimitive } from "../controls/primitive";
import { headlessSelect } from "../controls/select";
import { HeadlessExamplesMenu } from "./ExamplesMenu";
import { HeadlessAssistantSheet } from "./Sheet";

export const headlessAssistantControls: TableAssistantSlots =
  /* @__PURE__ */ assistantKitControls({
    classPrefix: "at-headless",
    button: headlessButton,
    select: headlessSelect,
    Composer: (props) =>
      h(HeadlessPrimitive, {
        as: "textarea",
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        placeholder: props.placeholder,
        class: [
          "at-headless-input",
          "at-headless-assistant-input",
          props.className,
        ],
        value: props.value,
        disabled: props.disabled,
        rows: 1,
        onInput: composerInput(props),
        onKeydown: props.onKeyDown,
      }),
    Sheet: (props) => h(HeadlessAssistantSheet, { ...props, key: props.part }),
    Menu: (props) => h(HeadlessExamplesMenu, props),
  });
export const headlessApprovalControls: ApprovalReviewSlots =
  /* @__PURE__ */ approvalKitControls(
    headlessAssistantControls.Button,
    "at-headless-approval-list"
  );
