import {
  approvalKitControls,
  type ApprovalReviewSlots,
  assistantKitControls,
  composerInput,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { Primitive } from "reka-ui";
import { h } from "vue";

import { rekaButton } from "../controls/basic";
import { rekaSelect } from "../controls/select";
import { RekaExamplesMenu } from "./ExamplesMenu";
import { RekaAssistantSheet } from "./Sheet";

export const rekaAssistantControls: TableAssistantSlots =
  /* @__PURE__ */ assistantKitControls({
    classPrefix: "at-reka",
    button: rekaButton,
    select: rekaSelect,
    Composer: (props) =>
      h(Primitive, {
        as: "textarea",
        "data-adapttable-part": props.part,
        "aria-label": props.label,
        placeholder: props.placeholder,
        class: ["at-reka-input", "at-reka-assistant-input", props.className],
        value: props.value,
        disabled: props.disabled,
        rows: 1,
        onInput: composerInput(props),
        onKeydown: props.onKeyDown,
      }),
    Sheet: (props) => h(RekaAssistantSheet, { ...props, key: props.part }),
    Menu: (props) => h(RekaExamplesMenu, props),
  });
export const rekaApprovalControls: ApprovalReviewSlots =
  /* @__PURE__ */ approvalKitControls(
    rekaAssistantControls.Button,
    "at-reka-approval-list"
  );
