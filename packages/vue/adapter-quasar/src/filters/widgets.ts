import {
  booleanFieldPart,
  type DataTableClassNames,
  type FilterFieldOptions,
  type FilterFieldPart,
  type FilterFieldSlots,
  type FilterWidget,
  multiSelectFieldPart,
  rangeFieldPart,
  selectFieldPart,
  textFieldPart,
} from "@adapttable/vue/adapter";
import { type FunctionalComponent, h } from "vue";

import QuasarBasicFilterField from "./QuasarBasicFilterField.vue";
import QuasarChecklistField from "./QuasarChecklistField.vue";
import { createQuasarDateFilterSlots } from "./quasarDateFilterSlots";

/** A field drawn by one shared field part, with the controls it names. */
function basicWidget(
  part: FilterFieldPart,
  draw?: (names: () => DataTableClassNames) => FilterFieldSlots
): FilterWidget {
  const render: FunctionalComponent<FilterFieldOptions<unknown>> = (props) =>
    h(QuasarBasicFilterField<unknown>, { ...props, parts: [part], draw });
  return { kinds: part.kinds, render };
}

const ChecklistField: FunctionalComponent<FilterFieldOptions<unknown>> = (
  props
) => h(QuasarChecklistField<unknown>, { ...props });

/** The Quasar text filter: its operator and its value. @public */
export const textFilterWidget = /* @__PURE__ */ basicWidget(textFieldPart);
/** The Quasar yes/no filter. @public */
export const booleanFilterWidget =
  /* @__PURE__ */ basicWidget(booleanFieldPart);
/** The Quasar single-choice filter. @public */
export const selectFilterWidget = /* @__PURE__ */ basicWidget(selectFieldPart);
/** The Quasar multiple-choice filter. @public */
export const multiSelectFilterWidget =
  /* @__PURE__ */ basicWidget(multiSelectFieldPart);
/** The Quasar searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: ChecklistField,
};
/** The Quasar operator-first number and date range filter. @public */
export const rangeFilterWidget = /* @__PURE__ */ basicWidget(
  rangeFieldPart,
  createQuasarDateFilterSlots
);

/** Every built-in widget: what the automatic filters form draws. */
export const FILTER_WIDGETS: readonly FilterWidget[] = [
  textFilterWidget,
  booleanFilterWidget,
  selectFilterWidget,
  multiSelectFilterWidget,
  checklistFilterWidget,
  rangeFilterWidget,
];
