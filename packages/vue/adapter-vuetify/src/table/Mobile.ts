import type { MobileCardsModel } from "@adapttable/vue";
import {
  type CardRegions,
  type DataTableClassNames,
  mergeVueAttrs,
  MobileCardsChrome,
  type TableChromeSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { cloneVNode, h, isVNode, type VNode, type VNodeChild } from "vue";
import {
  VCard,
  VCardActions,
  VCardItem,
  VCardText,
} from "vuetify/components/VCard";

import { VuetifySurface } from "./VuetifySurface";

/** The labelled fields under the name this kit gives their list. */
function namedFields(fields: VNodeChild): VNodeChild {
  return isVNode(fields) && fields.type === "dl"
    ? cloneVNode(fields, { "data-adapttable-part": "card-fields" })
    : fields;
}

/**
 * One row as a Vuetify card: the select control, the title and the detail
 * toggle in `VCardItem`, the fields in `VCardText`, reorder and the row's
 * actions in `VCardActions`.
 */
export function vuetifyCard<TRow>(regions: CardRegions<TRow>): VNode {
  const { key, ...attrs } = regions.attrs;
  const header = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return h(
    VuetifySurface,
    {
      key: key as PropertyKey | undefined,
      component: VCard,
      attrs: mergeVueAttrs(attrs, {
        class: "adapttable-vuetify-card",
        tag: "article",
        variant: "outlined",
      }),
    },
    {
      default: () => [
        header
          ? h(
              VCardItem,
              { class: "adapttable-vuetify-card-header" },
              {
                prepend: regions.select ? () => regions.select : undefined,
                default: () => regions.title,
                append: regions.expand ? () => regions.expand : undefined,
              }
            )
          : null,
        h(
          VCardText,
          { class: "adapttable-vuetify-card-body" },
          { default: () => namedFields(regions.fields) }
        ),
        footer
          ? h(
              VCardActions,
              { class: "adapttable-vuetify-card-footer" },
              { default: () => [regions.reorder, regions.actions] }
            )
          : null,
        regions.detail,
      ],
    }
  );
}

/** Responsive cards: the binding's card list, each row in a Vuetify card. */
export const VuetifyMobile = /* @__PURE__ */ withProps(
  function VuetifyMobile<TRow>(props: {
    readonly model: MobileCardsModel<TRow>;
    readonly controls: TableChromeSlots<TRow>;
    readonly classNames: DataTableClassNames;
  }): VNodeChild {
    const { model, controls, classNames } = props;
    return h(MobileCardsChrome<TRow>, {
      model: {
        ...model,
        attrs: mergeVueAttrs(model.attrs, {
          class: "adapttable-vuetify-cards",
        }),
      },
      slots: controls,
      classNames,
      card: vuetifyCard,
    });
  },
  ["model", "controls", "classNames"]
);
