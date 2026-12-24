import type { CardRegions } from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

import { VuesticCard } from "./VuesticCard";

/**
 * One row in Vuestic UI's own card: the select control, the title and the
 * detail toggle in its title, the fields and the detail in its content,
 * reorder and the row's actions in its actions.
 */
export function vuesticCard<TRow>(regions: CardRegions<TRow>): VNodeChild {
  const head = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    VuesticCard,
    { attrs: regions.attrs, class: "adapttable-vuestic-ui-mobile-card" },
    {
      default: () => [regions.fields, regions.detail],
      ...(head
        ? {
            header: () =>
              h("div", { class: "adapttable-vuestic-ui-card-head" }, [
                regions.select,
                regions.title,
                regions.expand,
              ]),
          }
        : undefined),
      ...(footer
        ? {
            footer: () =>
              h("div", { class: "adapttable-vuestic-ui-card-footer" }, [
                regions.reorder,
                regions.actions,
              ]),
          }
        : undefined),
    }
  );
}
