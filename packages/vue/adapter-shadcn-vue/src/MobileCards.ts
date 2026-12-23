import {
  type CardRegions,
  MobileCardsChrome,
  type TableChromeClassNames,
  type TableChromeSlots,
  type UseDataTableShellResult,
  withProps,
} from "@adapttable/vue/adapter";
import { h, type VNode, type VNodeChild } from "vue";

import Card from "./components/card/Card.vue";
import CardContent from "./components/card/CardContent.vue";
import CardFooter from "./components/card/CardFooter.vue";
import CardHeader from "./components/card/CardHeader.vue";
import { shadcnControlAttrs } from "./controls";

type MobileModel<TRow> = UseDataTableShellResult<TRow>["mobile"]["value"];

/**
 * One row as a shadcn-vue card: the select control, the title and the detail
 * toggle in `CardHeader`, the fields in `CardContent`, and reorder and the
 * row's actions in `CardFooter`.
 */
export function shadcnCard<TRow>(regions: CardRegions<TRow>): VNode {
  const { key, ...attrs } = regions.attrs;
  const header = regions.select || regions.title || regions.expand;
  const footer = regions.reorder || regions.actions;
  return h(
    Card,
    {
      ...shadcnControlAttrs(attrs),
      key: key as PropertyKey | undefined,
      as: "article",
    },
    () => [
      header
        ? h(CardHeader, null, () => [
            regions.select,
            h("div", { class: "min-w-0 flex-1 text-base font-semibold" }, [
              regions.title,
            ]),
            regions.expand,
          ])
        : null,
      h(CardContent, null, () => [regions.fields, regions.detail]),
      footer
        ? h(CardFooter, null, () => [regions.reorder, regions.actions])
        : null,
    ]
  );
}

/** The binding's card list, each row in a shadcn-vue card. */
export const ShadcnMobileCards = /* @__PURE__ */ withProps(
  function ShadcnMobileCards<TRow>(props: {
    readonly model: MobileModel<TRow>;
    readonly controls: TableChromeSlots<TRow>;
    readonly classNames: TableChromeClassNames;
  }): VNodeChild {
    return h(MobileCardsChrome<TRow>, {
      model: props.model,
      slots: { ...props.controls, Card: shadcnCard<TRow> },
      classNames: props.classNames,
    });
  },
  ["model", "controls", "classNames"]
);
