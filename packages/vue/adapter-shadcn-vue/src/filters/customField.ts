import { useRegisteredFilterRender } from "@adapttable/vue/adapter";
import { defineComponent } from "vue";

import {
  basicFieldProps,
  type BasicFilterFieldProps,
} from "./BasicFilterField";

// The binding calls the registered render through the field's action owner,
// so a retired field cannot write through it.
export const CustomField = defineComponent(
  (props: BasicFilterFieldProps<unknown>) => {
    const content = useRegisteredFilterRender(() => props);
    return () => content.value ?? null;
  },
  { name: "ShadcnCustomFilterField", props: [...basicFieldProps] }
);
