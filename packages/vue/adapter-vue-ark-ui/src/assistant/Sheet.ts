import {
  type TableAssistantSheetProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { DialogRoot } from "@ark-ui/vue";
import { defineComponent, h, type PropType } from "vue";

import { arkDialogLayer, OVERLAY_PRESENCE } from "../controls/dialog";

/** Chrome chooses initial and return focus; Dialog contains it and owns the layer. */
const KEEP_FOCUS = () => false as const;

export const ArkAssistantSheet = defineComponent(
  (props: TableAssistantSheetProps) => {
    const active = useScopeActivity();
    return () => {
      const close = props.onClose;
      return h(
        DialogRoot,
        {
          ...OVERLAY_PRESENCE,
          open: active.value && props.open,
          "aria-label": props.label,
          initialFocusEl: KEEP_FOCUS,
          restoreFocus: false,
          onOpenChange: (details: { readonly open: boolean }) => {
            if (
              !details.open &&
              active.value &&
              props.open &&
              props.onClose === close
            )
              close();
          },
        },
        {
          default: () =>
            arkDialogLayer({
              content: {
                class: [
                  "adapttable-ark-ui-surface",
                  "adapttable-ark-ui-assistant-sheet",
                  props.className,
                ],
                dir: props.dir,
                "data-adapttable-part": props.part,
              },
              children: () => props.children,
              positionerClass: "adapttable-ark-ui-sheet-positioner",
            }),
        }
      );
    };
  },
  {
    name: "ArkAssistantSheet",
    props: {
      label: { type: String as PropType<TableAssistantSheetProps["label"]> },
      part: { type: String as PropType<TableAssistantSheetProps["part"]> },
      className: {
        type: String as PropType<TableAssistantSheetProps["className"]>,
      },
      dir: { type: String as PropType<TableAssistantSheetProps["dir"]> },
      open: {
        type: Boolean as PropType<TableAssistantSheetProps["open"]>,
        default: undefined,
      },
      onClose: {
        type: Function as PropType<TableAssistantSheetProps["onClose"]>,
      },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          TableAssistantSheetProps["children"]
        >,
        default: undefined,
      },
    },
  }
);
