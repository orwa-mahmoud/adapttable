import {
  type ContextMenuSlots,
  useContextMenuFrame,
} from "@adapttable/vue/adapter";
import {
  ContextMenuContent,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuTrigger,
} from "reka-ui";
import { defineComponent, h } from "vue";

type Props = Parameters<ContextMenuSlots["Surface"]>[0] & {
  readonly dir: "ltr" | "rtl";
};

/** The binding supplies the anchor host; the documented trigger owns vendor positioning. */
export const RekaContextSurface = defineComponent(
  (props: Props) => {
    const content = () =>
      h(
        ContextMenuContent,
        {
          class: ["at-reka-menu", props.className],
          "data-adapttable-part": "context-menu",
          "aria-label": props.label,
          collisionPadding: 8,
          // The binding closes before running an action and owns return focus.
          onCloseAutoFocus: (event: Event) => event.preventDefault(),
        },
        { default: () => props.children }
      );
    return useContextMenuFrame(
      {
        root: ContextMenuRoot,
        trigger: ContextMenuTrigger,
        portal: ContextMenuPortal,
      },
      props,
      content
    );
  },
  {
    name: "RekaContextSurface",
    props: [
      "at",
      "anchorRef",
      "label",
      "onClose",
      "container",
      "children",
      "className",
      "dir",
    ],
  }
);
