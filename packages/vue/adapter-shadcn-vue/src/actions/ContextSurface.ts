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

import { menuClass } from "./controls";

type Props = Parameters<ContextMenuSlots["Surface"]>[0] & {
  readonly dir: "ltr" | "rtl";
};

/** The binding supplies the anchor host; the documented trigger owns vendor positioning. */
export const ShadcnContextSurface = defineComponent(
  (props: Props) => {
    const content = () =>
      h(
        ContextMenuContent,
        {
          class: [menuClass, props.className],
          "data-adapttable-part": "context-menu",
          "data-slot": "context-menu-content",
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
    name: "ShadcnContextSurface",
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
