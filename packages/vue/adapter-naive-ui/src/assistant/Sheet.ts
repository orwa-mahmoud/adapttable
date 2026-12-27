import {
  type TableAssistantSheetProps,
  useAssistantSheet,
  useFullscreenContainer,
} from "@adapttable/vue/adapter";
import { NDrawer, NDrawerContent } from "naive-ui";
import { defineComponent, h } from "vue";

/**
 * Chrome chooses initial and return focus; NDrawer contains focus and owns
 * the portal. Escape and mask dismissal become one close request to the
 * host, and the drawer stays open until the host closes it.
 */
export const NaiveAssistantSheet = defineComponent(
  (props: TableAssistantSheetProps) => {
    const { active, requestClose, keydown } = useAssistantSheet(props);
    const container = useFullscreenContainer();
    return () => {
      if (!active.value) return null;
      return h(
        NDrawer,
        {
          show: props.open,
          placement: props.dir === "rtl" ? "left" : "right",
          width: "min(28rem, 100vw)",
          to: container(),
          autoFocus: false,
          closeOnEsc: false,
          maskClosable: false,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": props.label,
          dir: props.dir,
          class: ["adapttable-naive-assistant-sheet", props.className],
          "data-adapttable-part": props.part,
          onKeydown: keydown,
          onMaskClick: requestClose,
        },
        {
          default: () =>
            h(NDrawerContent, {}, { default: () => props.children }),
        }
      );
    };
  },
  {
    name: "NaiveAssistantSheet",
    props: ["label", "part", "className", "dir", "open", "onClose", "children"],
  }
);
