import type { ComposedFeature, UrlStateAdapter } from "@adapttable/vue";
import { computed, defineComponent, h, type PropType } from "vue";

import { useShowcaseKit } from "./showcaseKit";

/**
 * The page's kit table, with the parts every matrix page shows: the search
 * box, the phone cards and, where the page keeps its view in the address bar,
 * the kit's `urlState()`. Every other prop, listener and slot reaches the kit.
 */
export const KitTable = defineComponent({
  name: "KitTable",
  inheritAttrs: false,
  props: {
    features: {
      type: Array as PropType<readonly ComposedFeature<never>[]>,
      default: () => [],
    },
    /** Keep the view in the address bar. */
    urlSync: { type: Boolean, default: true },
    /** This table's names there. */
    urlKey: { type: String, default: undefined },
    urlAdapter: {
      type: Object as PropType<UrlStateAdapter>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    const kit = useShowcaseKit();
    const features = computed(() => [
      kit.search(),
      kit.cards(),
      ...(props.urlSync
        ? [kit.urlState({ key: props.urlKey, adapter: props.urlAdapter })]
        : []),
      ...props.features,
    ]);
    return () =>
      h(kit.DataTable, { ...attrs, features: features.value }, slots);
  },
});
