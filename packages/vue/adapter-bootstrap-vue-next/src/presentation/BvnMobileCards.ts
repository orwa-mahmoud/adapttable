import type { CardRegions } from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

import { BvnCard } from "./BvnCard";

/**
 * One row in BootstrapVue Next's own card: the select control, the title and
 * the detail toggle in its header, the fields and the detail in its body,
 * reorder and the row's actions in its footer.
 */
export function bvnCard<TRow>(regions: CardRegions<TRow>): VNodeChild {
  const head = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    BvnCard,
    {
      attrs: regions.attrs,
      class: "adapttable-bootstrap-vue-next-mobile-card",
    },
    {
      default: () => [regions.fields, regions.detail],
      ...(head
        ? {
            header: () =>
              h("div", { class: "adapttable-bootstrap-vue-next-card-head" }, [
                regions.select,
                regions.title,
                regions.expand,
              ]),
          }
        : undefined),
      ...(footer
        ? {
            footer: () =>
              h("div", { class: "adapttable-bootstrap-vue-next-card-footer" }, [
                regions.reorder,
                regions.actions,
              ]),
          }
        : undefined),
    }
  );
}
