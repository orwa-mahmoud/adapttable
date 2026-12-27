import type { Attrs } from "@adapttable/vue";
import { toVueAttrs } from "@adapttable/vue/adapter";
import UProseTd from "@nuxt/ui/components/prose/Td.vue";
import { h, type VNode, type VNodeChild } from "vue";

import NuxtCard from "./NuxtCard.vue";
import NuxtTablePart from "./NuxtTablePart.vue";

function key(attrs: Attrs): string | number | symbol | undefined {
  const value = attrs.key;
  return typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "symbol"
    ? value
    : undefined;
}

/** These public Prose components render the corresponding native element. */
export function tablePart(
  part: "thead" | "tbody" | "tr" | "th" | "td",
  attrs: Attrs,
  children: VNodeChild = []
): VNode {
  return h(NuxtTablePart, { key: key(attrs), part, attrs }, () => children);
}

const COMPACT_CELL = { base: "px-2 py-1.5 text-xs" };

/**
 * A body cell. One nobody asked the element of is the library's cell itself;
 * the wrapper that follows an element ref is for the cells that carry one.
 *
 * @param compact - The table's density, read by the caller, so a density
 *   change draws the cells again.
 */
export function tableCell(
  compact: boolean,
  attrs: Attrs,
  children: VNodeChild = []
): VNode {
  if (typeof attrs.ref === "function") return tablePart("td", attrs, children);
  return h(
    UProseTd,
    { ...toVueAttrs(attrs), ui: compact ? COMPACT_CELL : undefined },
    () => children
  );
}

export function nuxtCard(attrs: Attrs, children: VNodeChild): VNode {
  return h(NuxtCard, { key: key(attrs), attrs }, () => children);
}
