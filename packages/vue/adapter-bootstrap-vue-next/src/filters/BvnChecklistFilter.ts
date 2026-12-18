import {
  ChecklistChrome,
  type ChecklistFilterProps,
  type ChecklistSlots,
  useChecklistModel,
  withProps,
} from "@adapttable/vue/adapter";
import {
  createVNode,
  defineComponent,
  h,
  type PropType,
  type SetupContext,
  type VNodeChild,
} from "vue";

import { bvnButton } from "../controls/button";
import BvnCheckbox from "../controls/BvnCheckbox.vue";
import BvnInput from "../controls/BvnInput.vue";

const controls: ChecklistSlots<VNodeChild> = {
  Search: (control) =>
    h(BvnInput, {
      type: "search",
      value: control.value,
      "aria-label": control.label,
      "data-adapttable-part": "filter-checklist-search",
      class: control.className,
      onChange: control.onChange,
    }),
  Button: (control) => bvnButton({ onClick: control.onClick }, control.label),
  Checkbox: (control) =>
    h("div", { class: "adapttable-bootstrap-vue-next-checklist-option" }, [
      h(BvnCheckbox, {
        "data-adapttable-part": "filter-checkbox",
        class: control.className,
        label: control.label,
        labelVisible: true,
        checked: control.checked,
        onChange: control.onChange,
      }),
      h(
        "span",
        {
          class: ["text-body-secondary", control.countClassName],
          "data-adapttable-part": "filter-checklist-count",
        },
        control.count
      ),
    ]),
};

// The presentation validates values; its key list preserves generic public
// components and Vue fallthrough attribute inference.
const checklistRuntimeProps = {
  def: { type: Object as PropType<ChecklistFilterProps<unknown>["def"]> },
  source: { type: Object as PropType<ChecklistFilterProps<unknown>["source"]> },
  labels: { type: Object as PropType<ChecklistFilterProps<unknown>["labels"]> },
  classNames: {
    type: Object as PropType<ChecklistFilterProps<unknown>["classNames"]>,
  },
};

const BvnChecklistFilterPresentation = defineComponent(
  (props: ChecklistFilterProps<unknown>) => {
    const model = useChecklistModel(() => props);
    return () => ChecklistChrome({ model: model.value, controls });
  },
  {
    name: "BvnChecklistFilterPresentation",
    props: checklistRuntimeProps,
  }
);

/** Preserve the canonical row contract without exposing versioned instance helpers. */
export const BvnChecklistFilter = /* @__PURE__ */ withProps(
  function BvnChecklistFilter<TRow>(
    props: ChecklistFilterProps<TRow>,
    context: Pick<SetupContext, "attrs">
  ) {
    return createVNode(BvnChecklistFilterPresentation, {
      ...context.attrs,
      ...props,
    });
  },
  Object.keys(checklistRuntimeProps)
);
