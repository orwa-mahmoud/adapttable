import {
  type ContextMenuSlots,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { MenuRoot } from "@ark-ui/vue";
import { defineComponent, h, type PropType, Teleport, useId } from "vue";

import { arkDirection } from "../controls/direction";
import { arkMenuContent, MENU_PRESENCE } from "../controls/menu";

type Props = Parameters<ContextMenuSlots["Surface"]>[0] & {
  readonly dir: "ltr" | "rtl";
};

const POSITIONING = {
  placement: "bottom-start",
  gutter: 0,
  overflowPadding: 8,
} as const;

/**
 * The binding supplies the point as an anchor host and owns whether the menu
 * is open. A zero-size reference inside that host is the element Ark places
 * the menu against; Ark owns navigation and dismissal.
 */
export const ArkContextSurface = defineComponent(
  (props: Props) => {
    const active = useScopeActivity();
    const reference = `${useId()}-reference`;
    // Ark names the menu after its trigger, so the reference carries the
    // menu's label, out of sight and out of the reading order.
    const marker = () =>
      h(
        "span",
        {
          id: reference,
          "aria-hidden": true,
          style: {
            position: "absolute",
            inset: 0,
            width: 0,
            height: 0,
            overflow: "hidden",
            clipPath: "inset(50%)",
            whiteSpace: "nowrap",
            pointerEvents: "none",
          },
        },
        props.label
      );
    const children = () => props.children;
    return () => {
      const live = active.value;
      const anchor = props.anchorRef.current;
      if (!live || !anchor) return null;
      const point = props.at;
      const changed = (details: { readonly open: boolean }) => {
        if (!details.open && active.value && props.at === point)
          props.onClose();
      };
      const menu = () =>
        h(
          MenuRoot,
          {
            ...MENU_PRESENCE,
            open: live,
            ids: { trigger: reference },
            positioning: POSITIONING,
            // The binding closes before running an action and owns return focus.
            closeOnSelect: false,
            onOpenChange: changed,
          },
          {
            default: () => [
              h(Teleport, { to: anchor }, [marker()]),
              arkMenuContent(
                {
                  class: props.className,
                  "aria-label": props.label,
                  "data-adapttable-part": "context-menu",
                },
                children,
                props.container ?? undefined
              ),
            ],
          }
        );
      return arkDirection(props.dir, menu);
    };
  },
  {
    name: "ArkContextSurface",
    props: {
      at: { type: Object as PropType<Props["at"]> },
      anchorRef: { type: Object as PropType<Props["anchorRef"]> },
      label: { type: String as PropType<Props["label"]> },
      onClose: { type: Function as PropType<Props["onClose"]> },
      container: { type: Object as PropType<Props["container"]> },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          Props["children"]
        >,
        default: undefined,
      },
      className: { type: String as PropType<Props["className"]> },
      dir: { type: String as PropType<Props["dir"]> },
    },
  }
);
