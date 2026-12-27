import type { ManagedCommandPaletteSurfaceProps } from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import { HeadlessDialog } from "../controls/dialog";

type Props = ManagedCommandPaletteSurfaceProps & {
  readonly dir: "ltr" | "rtl";
  readonly container?: HTMLElement;
};

/** Dialog owns dismissal and focus; Chrome supplies the original opener and lifetime. */
export const HeadlessCommandDialog = defineComponent(
  (props: Props) => {
    let opener: HTMLElement | null = null;
    return () => {
      if (props.open && !opener) {
        const current = document.activeElement;
        opener =
          props.getOpener() ??
          (current instanceof HTMLElement ? current : null);
      }
      return h(
        HeadlessDialog,
        {
          open: props.open,
          label: props.label,
          dir: props.dir,
          part: "command-palette",
          className: ["at-headless-command-dialog", props.className]
            .filter(Boolean)
            .join(" "),
          container: props.container,
          onClose: () => {
            if (props.isCurrent()) props.onClose();
          },
          onClosed: () => {
            const target = opener;
            opener = null;
            if (props.isCurrent() && target?.isConnected) target.focus();
          },
        },
        { default: () => props.children }
      );
    };
  },
  {
    name: "HeadlessCommandDialog",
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
