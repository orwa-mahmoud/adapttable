import type { MobileCardsModel } from "@adapttable/vue";
import {
  type CardRegions,
  mergeVueAttrs,
  MobileCardsChrome,
  NO_CLASS_NAMES,
  type TableChromeClassNames,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { QCardActions } from "quasar";
import { h, type VNode, type VNodeChild } from "vue";

import { part } from "./parts";

/**
 * One row as a Quasar card: the select control, the title and the detail
 * toggle in the first `QCardSection`, the fields in the next, and reorder and
 * the row's actions in `QCardActions` under a `QSeparator`.
 */
export function quasarCard<TRow>(regions: CardRegions<TRow>): VNode {
  const header = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return part(
    "card",
    mergeVueAttrs(regions.attrs, {
      class: "adapttable-quasar-card",
      tag: "article",
      flat: true,
      bordered: true,
    }),
    [
      header
        ? part("section", { class: "adapttable-quasar-card-header" }, [
            regions.select,
            h("div", { class: "adapttable-quasar-card-title" }, [
              regions.title,
            ]),
            regions.expand,
          ])
        : null,
      part("section", { class: "adapttable-quasar-card-body" }, [
        regions.fields,
      ]),
      footer ? part("separator", {}) : null,
      footer
        ? h(
            QCardActions,
            { class: "adapttable-quasar-card-footer" },
            { default: () => [regions.reorder, regions.actions] }
          )
        : null,
      regions.detail,
    ]
  );
}

/** The same prepared rows on the binding's card list, each in a Quasar card. */
export function QuasarMobile<TRow>({
  model,
  slots,
  classNames = NO_CLASS_NAMES,
}: {
  readonly model: MobileCardsModel<TRow>;
  readonly slots: TableChromeSlots<TRow>;
  readonly classNames?: TableChromeClassNames;
}): VNodeChild {
  return h(MobileCardsChrome<TRow>, {
    model: {
      ...model,
      attrs: mergeVueAttrs(model.attrs, { class: "adapttable-quasar-cards" }),
    },
    slots,
    classNames,
    card: quasarCard,
  });
}
