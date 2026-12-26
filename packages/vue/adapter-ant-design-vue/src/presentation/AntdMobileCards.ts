import { type CardRegions } from "@adapttable/vue/adapter";
import { h, type VNode, type VNodeChild } from "vue";

import { AntdCard } from "./AntdCard";

/**
 * Ant Design Vue draws a card's action bar as a list with one entry. The card
 * is itself an entry of the table's list, so the bar is plain layout to a
 * screen reader.
 */
function plainActionBar({ el }: VNode): void {
  if (!(el instanceof Element)) return;
  const entry = el.closest("li");
  entry?.setAttribute("role", "none");
  entry?.parentElement?.setAttribute("role", "none");
}

/**
 * One row in Ant Design Vue's own card: the select control and the title in
 * its head, the detail toggle in `extra`, the fields and the detail in its
 * body, reorder and the row's actions in its action bar.
 */
export function antdCard<TRow>(regions: CardRegions<TRow>): VNodeChild {
  const head = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    AntdCard,
    {
      attrs: regions.attrs,
      class: "adapttable-ant-design-vue-mobile-card",
      size: "small",
    },
    {
      default: () => [regions.fields, regions.detail],
      ...(head
        ? {
            title: () =>
              h("div", { class: "adapttable-ant-design-vue-card-head" }, [
                regions.select,
                regions.title,
              ]),
          }
        : undefined),
      ...(regions.expand ? { extra: () => regions.expand } : undefined),
      ...(footer
        ? {
            actions: () => [
              h(
                "div",
                {
                  class: "adapttable-ant-design-vue-card-footer",
                  onVnodeMounted: plainActionBar,
                },
                [regions.reorder, regions.actions]
              ),
            ],
          }
        : undefined),
    }
  );
}
