import type { Attrs, ElementRef } from "@adapttable/vue";
import { toVueAttrs, useElementRef } from "@adapttable/vue/adapter";
import { computed, defineComponent, h, type PropType, shallowRef } from "vue";

import { withoutAttrs } from "./attrs";

/**
 * The `<table>` of a Nuxt UI table: it takes the binding's attributes, and
 * tells the binding's own `ref` of its element.
 */
export default defineComponent({
  name: "NuxtTableRoot",
  inheritAttrs: false,
  props: { attrs: { type: Object as PropType<Attrs>, required: true } },
  setup(props, { slots }) {
    const table = shallowRef<HTMLTableElement | null>(null);
    const attrs = computed(() =>
      toVueAttrs(withoutAttrs(props.attrs, ["ref"]))
    );
    useElementRef(
      () => table.value,
      () => {
        const ref = props.attrs.ref;
        return typeof ref === "function"
          ? (ref as ElementRef<HTMLTableElement>)
          : undefined;
      }
    );
    return () => h("table", { ...attrs.value, ref: table }, slots.default?.());
  },
});
