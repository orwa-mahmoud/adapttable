import {
  type ManagedCommandPaletteSurfaceProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType, shallowRef } from "vue";

import { VuesticDialog } from "../overlays/VuesticDialog";

/** A Vuestic UI modal; its Escape and outside press close the palette. */
export const VuesticCommandSurface = defineComponent(
  (props: {
    readonly control: ManagedCommandPaletteSurfaceProps;
    readonly container?: HTMLElement;
    readonly dir?: "ltr" | "rtl";
  }) => {
    const active = useScopeActivity();
    const body = shallowRef<HTMLElement | null>(null);
    return () => {
      const owner = props.control;
      const close = () => {
        if (active.value && owner.isCurrent()) owner.onClose();
      };
      return h(
        VuesticDialog,
        {
          open: active.value && owner.open && owner.isCurrent(),
          title: owner.label,
          className: owner.className,
          dir: props.dir,
          container: props.container,
          width: "min(32rem, calc(100vw - 2rem))",
          dismissOnOutside: true,
          onDismiss: close,
        },
        {
          default: () =>
            h("div", { ref: body, "data-adapttable-part": "command-palette" }, [
              owner.children,
            ]),
        }
      );
    };
  },
  {
    name: "VuesticCommandSurface",
    props: {
      control: { type: Object as PropType<ManagedCommandPaletteSurfaceProps> },
      container: { type: Object as PropType<HTMLElement | undefined> },
      dir: { type: String as PropType<("ltr" | "rtl") | undefined> },
    },
  }
);
