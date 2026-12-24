import type { MobileCardsModel } from "@adapttable/vue";
import {
  type CardRegions,
  mergeVueAttrs,
  MobileCardsChrome,
  NO_CLASS_NAMES,
  type TableChromeSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { NCard } from "naive-ui";
import { h, type VNode, type VNodeChild } from "vue";

import type { DataTableClassNames } from "../types";
import { naiveElement } from "./nativeElement";

/**
 * NCard marks its header a heading twice over and gives neither a level. A row
 * in a list is no section of the page, so the marks come off.
 */
function plainHeader({ el }: VNode): void {
  if (!(el instanceof Element)) return;
  for (const part of el.querySelectorAll(
    ":scope > .n-card-header, :scope > .n-card-header > .n-card-header__main"
  ))
    part.setAttribute("role", "none");
}

/**
 * One row as a Naive card: the select control and the title in `header`, the
 * detail toggle in `header-extra`, the fields in the body, and reorder and the
 * row's actions in the segmented `action` footer.
 */
export function naiveCard<TRow>(regions: CardRegions<TRow>): VNode {
  // NCard draws its `header-extra` only beside a header.
  const header = [regions.select, regions.title, regions.expand].some(Boolean);
  const footer = [regions.reorder, regions.actions].some(Boolean);
  return naiveElement(
    NCard,
    mergeVueAttrs(regions.attrs, {
      size: "small",
      segmented: { action: true },
      class: "adapttable-naive-card",
      onVnodeMounted: plainHeader,
      onVnodeUpdated: plainHeader,
    }),
    {
      header: header
        ? () =>
            h("div", { class: "adapttable-naive-card-header" }, [
              regions.select,
              regions.title,
            ])
        : undefined,
      "header-extra": regions.expand ? () => regions.expand : undefined,
      default: () => [regions.fields, regions.detail],
      action: footer
        ? () =>
            h("div", { class: "adapttable-naive-card-footer" }, [
              regions.reorder,
              regions.actions,
            ])
        : undefined,
    }
  );
}

/** Genuine Naive cards on the binding's card list. */
export const NaiveMobileCards = /* @__PURE__ */ withProps(
  function NaiveMobileCards<TRow>(props: {
    readonly model: MobileCardsModel<TRow>;
    readonly controls: TableChromeSlots<TRow>;
    readonly classNames?: DataTableClassNames;
  }): VNodeChild {
    const { model, controls, classNames = NO_CLASS_NAMES } = props;
    return h(MobileCardsChrome<TRow>, {
      model: {
        ...model,
        attrs: mergeVueAttrs(model.attrs, { class: "adapttable-naive-cards" }),
      },
      slots: controls.Card ? controls : { ...controls, Card: naiveCard<TRow> },
      classNames,
    });
  },
  ["model", "controls", "classNames"]
);
