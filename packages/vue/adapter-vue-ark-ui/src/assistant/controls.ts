import {
  approvalKitControls,
  type ApprovalReviewSlots,
  assistantKitControls,
  composerInput,
  type TableAssistantSlots,
} from "@adapttable/vue/adapter";
import { FieldTextarea } from "@ark-ui/vue";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkSelect } from "../controls/select";
import { ArkExamplesMenu } from "./ExamplesMenu";
import { ArkAssistantSheet } from "./Sheet";

export const arkAssistantControls: TableAssistantSlots =
  /* @__PURE__ */ assistantKitControls({
    classPrefix: "adapttable-ark-ui",
    button: arkButton,
    select: arkSelect,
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
        onInput: composerInput(props),
        onKeydown: props.onKeyDown,
      }),
    Sheet: (props) => h(ArkAssistantSheet, { ...props, key: props.part }),
    Menu: (props) => h(ArkExamplesMenu, props),
  });
export const arkApprovalControls: ApprovalReviewSlots =
  /* @__PURE__ */ approvalKitControls(
    arkAssistantControls.Button,
    "adapttable-ark-ui-approval-list"
  );
