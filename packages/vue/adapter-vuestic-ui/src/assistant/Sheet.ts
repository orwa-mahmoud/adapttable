import {
  type TableAssistantSheetProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType, shallowRef, watch } from "vue";

import { firstTabbable } from "../controls/focusTrap";
import { VuesticDialog } from "../overlays/VuesticDialog";

/**
 * Chrome chooses initial and return focus; a Vuestic UI modal drawn as an
 * edge sheet keeps focus inside and owns the portal. Escape and backdrop
 * dismissal become one close request to the host, and the sheet stays open
 * until the host closes it.
 */
export const VuesticAssistantSheet = defineComponent(
  (props: TableAssistantSheetProps) => {
    const active = useScopeActivity();
    const requestClose = () => {
      if (active.value && props.open) props.onClose();
    };
    const panel = shallowRef<HTMLElement | null>(null);
    // One callback for every render, so the panel's ref never toggles.
    const setPanel = (element: unknown) => {
      panel.value = element instanceof HTMLElement ? element : null;
    };
    // The sheet moves in after mounting, so focus the chrome placed while it
    // was hidden never lands. When the panel first renders, focus moves to
    // the conversation's input, or else its first control.
    watch(panel, (current, _previous, onCleanup) => {
      if (!current || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        if (current.getClientRects().length === 0) return;
        observer.disconnect();
        // The modal focuses the panel itself as it opens; focus a reader has
        // already moved to a control inside stays there.
        const focused = document.activeElement;
        if (!props.open || (focused !== current && current.contains(focused)))
          return;
        (
          current.querySelector<HTMLElement>(
            '[data-adapttable-part="assistant-input"]'
          ) ??
          firstTabbable(current) ??
          current
        ).focus({ preventScroll: true });
      });
      observer.observe(current);
      onCleanup(() => observer.disconnect());
    });
    return () => {
      if (!active.value) return null;
      return h(
        VuesticDialog,
        {
          open: props.open,
          sheet: true,
          innerDialog: true,
          dir: props.dir,
          // Relative to the overlay, which excludes a classic scrollbar or a
          // reserved gutter; 100vw does not.
          width: "min(28rem, 100%)",
          className: "adapttable-vuestic-ui-assistant-sheet",
          dismissOnOutside: true,
          // Chrome places the initial focus and returns it to the launcher.
          initialFocus: () => panel.value,
          returnFocus: false,
          onDismiss: requestClose,
        },
        {
          // The dialog's role, name, part and key handling live on the panel.
          default: () =>
            h(
              "div",
              {
                ref: setPanel,
                role: "dialog",
                "aria-modal": "true",
                "aria-label": props.label,
                "data-adapttable-part": props.part,
                dir: props.dir,
                tabindex: -1,
                class: props.className,
                // A definite height, so the surface inside fills the sheet.
                style: { blockSize: "100%", outline: "none" },
              },
              [props.children]
            ),
        }
      );
    };
  },
  {
    name: "VuesticAssistantSheet",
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
