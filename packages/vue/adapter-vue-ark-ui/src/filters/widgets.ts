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

/** The Ark UI text filter: its operator and its value. @public */
export const textFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  textFieldPart
);
/** The Ark UI yes/no filter. @public */
export const booleanFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  booleanFieldPart
);
/** The Ark UI single-choice filter. @public */
export const selectFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  selectFieldPart
);
/** The Ark UI multiple-choice filter. @public */
export const multiSelectFilterWidget = /* @__PURE__ */ fieldPartWidget(
  BasicFilterField,
  multiSelectFieldPart
);
/** The Ark UI searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: ChecklistFilterField,
};
/** The Ark UI operator-first number and date range filter. @public */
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
