import {
  booleanFieldPart,
  fieldPartWidget,
  type FilterWidget,
  multiSelectFieldPart,
  rangeFieldPart,
  selectFieldPart,
  textFieldPart,
} from "@adapttable/vue/adapter";

import BasicFilterField from "./BasicFilterField.vue";
import ChecklistFilterField from "./ChecklistFilterField.vue";

/** The Reka UI text filter: its operator and its value. @public */
export const textFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  textFieldPart
);
/** The Reka UI yes/no filter. @public */
export const booleanFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  booleanFieldPart
);
/** The Reka UI single-choice filter. @public */
export const selectFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  selectFieldPart
);
/** The Reka UI multiple-choice filter. @public */
export const multiSelectFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  multiSelectFieldPart
);
/** The Reka UI searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: ChecklistFilterField,
};
/** The Reka UI operator-first number and date range filter. @public */
export const rangeFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  rangeFieldPart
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
