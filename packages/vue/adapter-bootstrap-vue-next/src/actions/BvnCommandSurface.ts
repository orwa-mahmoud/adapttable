import {
  type ManagedCommandPaletteSurfaceProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BModal } from "bootstrap-vue-next";
import { defineComponent, h, type PropType } from "vue";

interface HideRequest {
  readonly trigger?: string | null;
  preventDefault(): void;
}

/** The BootstrapVue Next modal owns focus trapping, Escape and outside dismissal. */
export const BvnCommandSurface = defineComponent(
  (props: {
    readonly control: ManagedCommandPaletteSurfaceProps;
    readonly container?: HTMLElement;
    readonly dir?: "ltr" | "rtl";
  }) => {
    const active = useScopeActivity();
    return () => {
      const owner = props.control;
      return h(
        BModal,
        {
          modelValue: active.value && owner.open && owner.isCurrent(),
          title: owner.label,
          class: owner.className,
          dir: props.dir,
          teleportTo: props.container ?? "body",
          lazy: true,
          unmountLazy: true,
          noFooter: true,
          noHeaderClose: true,
          // The table owns the open state: a request to close from Escape or
          // the backdrop is passed on, and the modal follows the answer.
          onHide: (event: HideRequest) => {
            if (event.trigger !== "esc" && event.trigger !== "backdrop") return;
            event.preventDefault();
            if (active.value && owner.isCurrent()) owner.onClose();
          },
        },
        {
          default: () =>
            h("div", { "data-adapttable-part": "command-palette" }, [
              owner.children,
            ]),
        }
      );
    };
  },
  {
    name: "BvnCommandSurface",
    props: {
      control: { type: Object as PropType<ManagedCommandPaletteSurfaceProps> },
      container: { type: Object as PropType<HTMLElement | undefined> },
      dir: { type: String as PropType<("ltr" | "rtl") | undefined> },
    },
  }
);
