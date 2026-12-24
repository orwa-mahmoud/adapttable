import { type CardRegions } from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

import { AntdCard } from "./AntdCard";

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
              h("div", { class: "adapttable-ant-design-vue-card-footer" }, [
                regions.reorder,
                regions.actions,
              ]),
            ],
          }
        : undefined),
    }
  );
}
