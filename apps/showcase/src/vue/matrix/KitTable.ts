import type { UrlStateAdapter } from "@adapttable/vue";
import type { DataTableProps } from "@adapttable/vue/adapter";
import { computed, defineComponent, h, type SetupContext } from "vue";

import { useShowcaseKit } from "./showcaseKit";

type KitTableProps<TRow> = DataTableProps<TRow> & {
  /** Whether the view is kept in the address bar. On unless it is `false`. */
  urlSync?: boolean;
  /** This table's names there. */
  urlKey?: string;
  urlAdapter?: UrlStateAdapter;
  /** The language of its text, on its root element. */
  lang?: string;
};

/**
 * The page's kit table, with the parts every matrix page shows: the search
 * box, the phone cards and, where the page keeps its view in the address bar,
 * the kit's `urlState()`. Every other prop, listener and slot reaches the kit.
 */
export const KitTable = defineComponent(
  <TRow>(props: KitTableProps<TRow>, { attrs, slots }: SetupContext) => {
    const kit = useShowcaseKit();
    const features = computed(() => [
      kit.search(),
      kit.cards(),
      ...(props.urlSync === false
        ? []
        : [kit.urlState({ key: props.urlKey, adapter: props.urlAdapter })]),
      ...(props.features ?? []),
    ]);
    return () =>
      h(kit.DataTable, { ...attrs, features: features.value }, slots);
  },
  {
    name: "KitTable",
    inheritAttrs: false,
    props: ["features", "urlSync", "urlKey", "urlAdapter"],
  }
);
