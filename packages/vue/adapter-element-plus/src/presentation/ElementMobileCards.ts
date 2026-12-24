import type { CardRegions } from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

import { ElementCard } from "./ElementCard";

/**
 * One row in Element Plus's own card: the select control, the title and the
 * detail toggle in its header, the fields and the detail in its body, reorder
 * and the row's actions in its footer.
 */
export function elementCard<TRow>(regions: CardRegions<TRow>): VNodeChild {
  const head = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    ElementCard,
    { attrs: regions.attrs, class: "adapttable-element-plus-mobile-card" },
    {
      default: () => [regions.fields, regions.detail],
      ...(head
        ? {
            header: () =>
              h("div", { class: "adapttable-element-plus-card-head" }, [
                regions.select,
                regions.title,
                regions.expand,
              ]),
          }
        : undefined),
      ...(footer
        ? {
            footer: () =>
              h("div", { class: "adapttable-element-plus-card-footer" }, [
                regions.reorder,
                regions.actions,
              ]),
          }
        : undefined),
    }
  );
}
