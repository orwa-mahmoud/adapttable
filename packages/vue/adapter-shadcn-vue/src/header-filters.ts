import type { StaticTableFeature } from "@adapttable/vue";
import {
  extendFeature,
  headerFilterSlotKey,
  slotRender,
  useDataTableClassNames,
  type VueHeaderFilterControlProps,
} from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";
import { defineComponent, h, type PropType } from "vue";

import { HeaderFilter } from "./filters/HeaderFilter";

const HeaderFeatureControl = defineComponent(
  (props: VueHeaderFilterControlProps<unknown>) => {
    const names = useDataTableClassNames();
    return () => h(HeaderFilter, { ...props, classNames: names.value });
  },
  {
    name: "ShadcnHeaderFeatureControl",
    props: {
      def: {
        type: Object as PropType<VueHeaderFilterControlProps<unknown>["def"]>,
      },
      source: {
        type: Object as PropType<
          VueHeaderFilterControlProps<unknown>["source"]
        >,
      },
      labels: {
        type: Object as PropType<
          VueHeaderFilterControlProps<unknown>["labels"]
        >,
      },
      registry: {
        type: Object as PropType<
          VueHeaderFilterControlProps<unknown>["registry"]
        >,
      },
      className: {
        type: String as PropType<
          VueHeaderFilterControlProps<unknown>["className"]
        >,
      },
      closeOnSelect: {
        type: Boolean as PropType<
          VueHeaderFilterControlProps<unknown>["closeOnSelect"]
        >,
        default: undefined,
      },
      dir: {
        type: String as PropType<VueHeaderFilterControlProps<unknown>["dir"]>,
      },
    },
  }
);

export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    slotRender(headerFilterSlotKey(), (props) =>
      h(HeaderFeatureControl, props)
    ),
  ]);
}
export { FilterHeaderControl } from "./filters/FilterHeaderControl";
export { FilterHeaderRow } from "./filters/FilterHeaderRow";
export type { HeaderFilterProps } from "./filters/HeaderFilter";
export { HeaderFilter } from "./filters/HeaderFilter";
export type {
  FilterHeaderControlOptions,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
