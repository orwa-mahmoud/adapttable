import type { MobileCardsModel } from "@adapttable/vue";
import {
  type CardRegions,
  mergeVueAttrs,
  MobileCardsChrome,
  NO_CLASS_NAMES,
  type TableChromeClassNames,
  type TableChromeSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h, type VNode } from "vue";

import NuxtCard from "../controls/NuxtCard.vue";

/**
 * One row as a Nuxt UI card: the select control, the title and the detail
 * toggle in the `header` slot, the fields in the body, and reorder and the
 * row's actions in the `footer` slot.
 */
export function nuxtRowCard<TRow>(regions: CardRegions<TRow>): VNode {
  const { key, ...attrs } = regions.attrs;
  const header = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    NuxtCard,
    {
      key: key as PropertyKey | undefined,
      attrs: mergeVueAttrs(attrs, { class: "adapttable-nuxt-card" }),
    },
    {
      header: header
        ? () =>
            h("div", { class: "adapttable-nuxt-card-header" }, [
              regions.select,
              h("div", { class: "adapttable-nuxt-card-title" }, [
                regions.title,
              ]),
              regions.expand,
            ])
        : undefined,
      default: () => [regions.fields, regions.detail],
      footer: footer
        ? () =>
            h("div", { class: "adapttable-nuxt-card-footer" }, [
              regions.reorder,
              regions.actions,
            ])
        : undefined,
    }
  );
}

/** Nuxt UI cards on the binding's card list. */
export const NuxtMobileCards = /* @__PURE__ */ withProps(
  function NuxtMobileCards<TRow>({
    model,
    slots,
    classNames = NO_CLASS_NAMES,
  }: {
    readonly model: MobileCardsModel<TRow>;
    readonly slots: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
  }): VNode {
    return h(MobileCardsChrome<TRow>, {
      model: {
        ...model,
        attrs: mergeVueAttrs(model.attrs, { class: "adapttable-nuxt-cards" }),
      },
      slots,
      classNames,
      card: nuxtRowCard,
    });
  },
  ["model", "slots", "classNames"]
);
