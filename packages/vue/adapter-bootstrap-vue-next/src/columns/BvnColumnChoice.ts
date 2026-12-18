import type { ColumnMenuSlots } from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType } from "vue";

import BvnSelect from "../controls/BvnSelect.vue";

type ChoiceControl = Parameters<ColumnMenuSlots["Choice"]>[0];
/**
 * A column menu choice on BootstrapVue Next's native select: its list is the
 * browser's own, so it needs no container inside the panel and its Escape
 * reaches the panel like any other key.
 */
export const BvnColumnChoice = defineComponent(
  (props: { readonly control: ChoiceControl }) => () =>
    h(BvnSelect, {
      ...props.control.attrs,
      value: props.control.value,
      options: props.control.options,
      onChange: props.control.onChange,
    }),
  {
    name: "BvnColumnChoice",
    props: {
      control: { type: Object as PropType<ChoiceControl> },
    },
  }
);
