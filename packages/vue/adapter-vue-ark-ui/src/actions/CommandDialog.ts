import type { ManagedCommandPaletteSurfaceProps } from "@adapttable/vue/adapter";
import { DialogRoot } from "@ark-ui/vue";
import { defineComponent, h, watch } from "vue";

import {
  arkDialogLayer,
  OVERLAY_PRESENCE,
  useReturnFocus,
} from "../controls/dialog";
import { arkDirection } from "../controls/direction";

type Props = ManagedCommandPaletteSurfaceProps & {
  readonly dir: "ltr" | "rtl";
  readonly container?: HTMLElement;
};

/** Dialog owns dismissal and focus; Chrome supplies the original opener and lifetime. */
export const ArkCommandDialog = defineComponent(
  (props: Props) => {
    let opener: HTMLElement | null = null;
    watch(
      () => props.open,
      (open) => {
        if (!open) return;
        const focused = document.activeElement;
        opener =
          props.getOpener() ??
          (focused instanceof HTMLElement ? focused : null);
      },
      { flush: "sync", immediate: true }
    );
    useReturnFocus(
      () => props.open,
      () => (props.isCurrent() ? opener : null)
    );
    const dialog = () =>
      h(
        DialogRoot,
        {
          ...OVERLAY_PRESENCE,
          open: props.open,
          "aria-label": props.label,
          restoreFocus: false,
          onOpenChange: (details: { readonly open: boolean }) => {
            if (!details.open && props.isCurrent()) props.onClose();
          },
        },
        {
          default: () =>
            arkDialogLayer({
              content: {
                dir: props.dir,
                class: [
                  "adapttable-ark-ui-surface",
                  "adapttable-ark-ui-command-dialog",
                  props.className,
                ],
                "data-adapttable-part": "command-palette",
              },
              children: () => props.children,
              to: props.container,
            }),
        }
      );
    return () => arkDirection(props.dir, dialog);
  },
  {
    name: "ArkCommandDialog",
    props: [
      "open",
      "isCurrent",
      "getOpener",
      "onClose",
      "label",
      "children",
      "className",
      "dir",
      "container",
    ],
  }
);
