import { eventHandlers } from "@adapttable/vue/adapter";
import { h, mergeProps, type VNode, type VNodeChild } from "vue";
import { VaDivider, VaMenuItem } from "vuestic-ui";

type MenuAttrs = Readonly<Record<string, unknown>>;

/**
 * A Vuestic UI menu list: the kit's `va-menu-list` table with `role="menu"`.
 * The kit's own list component keeps only `VaMenuItem` children it can name
 * and keys every item alike, so a list whose items come from the table's
 * chrome (keyed fragments, separators) is laid out in the same markup here.
 */
export function vuesticMenuList(attrs: MenuAttrs, items: VNodeChild): VNode {
  return h(
    "table",
    mergeProps({ class: "va-menu-list", role: "menu", tabindex: -1 }, attrs),
    [h("tbody", null, [items])]
  );
}

/**
 * One Vuestic UI menu item. A press and the keyboard both arrive as a click,
 * and a disabled item takes neither. An icon stands in the item's icon cell.
 */
export function vuesticMenuItem(
  attrs: MenuAttrs & { readonly disabled?: boolean },
  content: VNodeChild,
  icon?: () => VNodeChild
): VNode {
  const { onClick, disabled, ...rest } = attrs;
  const handlers = eventHandlers<MouseEvent>(onClick);
  return h(
    VaMenuItem,
    {
      ...rest,
      disabled: disabled === true,
      onClick: (event: MouseEvent) => {
        if (disabled === true) return;
        for (const handler of handlers) handler(event);
      },
    },
    {
      default: () => content,
      ...(icon
        ? {
            "left-icon": () =>
              h(
                "span",
                { class: "va-menu-item__icon--left", "aria-hidden": "true" },
                [icon()]
              ),
          }
        : {}),
    }
  );
}

/** A separator row holding Vuestic UI's divider. */
export function vuesticMenuSeparator(attrs: MenuAttrs): VNode {
  return h("tr", mergeProps({ role: "separator" }, attrs), [
    h("td", { colspan: 3 }, [h(VaDivider)]),
  ]);
}
