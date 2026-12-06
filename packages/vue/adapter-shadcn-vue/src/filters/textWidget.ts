import {
  type FilterFieldPart,
  type FilterWidget,
  textFieldPart,
} from "@adapttable/vue/adapter";
import { type FunctionalComponent, h } from "vue";

import {
  type BasicFilterFieldProps,
  PartsFilterField,
} from "./BasicFilterField";

function basicWidget(part: FilterFieldPart): FilterWidget {
  const render: FunctionalComponent<BasicFilterFieldProps<unknown>> = (props) =>
    h(PartsFilterField, { ...props, parts: [part] });
  return { kinds: part.kinds, render };
}

/** The shadcn-vue text filter: its operator and its value. @public */
export const textFilterWidget = /* @__PURE__ */ basicWidget(textFieldPart);
