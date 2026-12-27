import {
  type TableAssistantSheetProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import { HeadlessDialog } from "../controls/dialog";

/** Chrome chooses initial/return focus; Dialog contains it and owns the portal. */
export const HeadlessAssistantSheet = defineComponent(
  (props: TableAssistantSheetProps) => {
    const active = useScopeActivity();
    return () => {
      const close = props.onClose;
      return h(
        HeadlessDialog,
        {
          open: active.value && props.open,
          label: props.label,
          dir: props.dir,
          part: props.part,
          className: ["at-headless-assistant-sheet", props.className]
            .filter(Boolean)
            .join(" "),
          onClose: () => {
            if (active.value && props.open && props.onClose === close) close();
          },
        },
        { default: () => props.children }
      );
    };
  },
  {
    name: "HeadlessAssistantSheet",
    props: ["label", "part", "className", "dir", "open", "onClose", "children"],
  }
);
