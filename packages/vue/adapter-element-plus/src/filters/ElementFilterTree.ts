import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  type FilterTreeSlots,
  type PopupLayer,
  useFilterTreeModel,
  usePopupLayer,
  withProps,
} from "@adapttable/vue/adapter";
import {
  type CollapseModelValue,
  ElCollapse,
  ElCollapseItem,
  ElFormItem,
  ElText,
} from "element-plus";
import {
  createVNode,
  defineComponent,
  h,
  type SetupContext,
  type VNodeChild,
} from "vue";

import { elementButton } from "../controls/button";
import ElementSelect from "../controls/ElementSelect.vue";
import { elementValueField } from "../controls/valueField";

/** A text of the builder, in the library's own type. */
const caption = (text: string, part: string, className?: string): VNodeChild =>
  h(
    ElText,
    { class: className, "data-adapttable-part": part },
    { default: () => text }
  );
const fieldLabel = (control: {
  readonly label: string;
  readonly labelClassName?: string;
}): VNodeChild =>
  caption(control.label, "filter-label", control.labelClassName);

const treeControls = (
  layer: () => PopupLayer
): FilterTreeSlots<VNodeChild> => ({
  Select: (control) =>
    h(
      ElFormItem,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        label: () => fieldLabel(control),
        default: () =>
          h(ElementSelect, {
            value: control.value,
            options: control.options,
            class: control.className,
            "aria-label": control.label,
            "data-adapttable-part": control.part,
            onChange: control.onChange,
            ...layer(),
          }),
      }
    ),
  Input: (control) =>
    h(
      ElFormItem,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        label: () => fieldLabel(control),
        default: () =>
          elementValueField(
            {
              value: control.value,
              type: control.type,
              class: control.className,
              "aria-label": control.label,
              "data-adapttable-part": "filter-input",
              onChange: control.onChange,
            },
            layer()
          ),
      }
    ),
  Button: (control) =>
    elementButton(
      {
        class: control.className,
        "data-adapttable-part": control.part,
        onClick: control.onClick,
      },
      control.label
    ),
  Disclosure: (control) =>
    h(
      ElCollapse,
      {
        modelValue: control.expanded ? ["query"] : [],
        class: control.className,
        "data-adapttable-part": "filter-tree",
        "onUpdate:modelValue": (value: CollapseModelValue) =>
          control.onExpandedChange(
            Array.isArray(value) && value.includes("query")
          ),
      },
      {
        default: () =>
          h(
            ElCollapseItem,
            { name: "query" },
            {
              title: () =>
                caption(
                  control.label,
                  "filter-tree-summary",
                  control.summaryClassName
                ),
              default: () => control.children,
            }
          ),
      }
    ),
});

const treeProps = {
  defs: null,
  source: null,
  labels: null,
  registry: null,
  classNames: null,
  defaultExpanded: { type: Boolean, default: undefined },
} satisfies Record<keyof FilterTreeBuilderProps<unknown>, unknown>;

const ElementFilterTreePresentation = defineComponent(
  (props: FilterTreeBuilderProps<unknown>) => {
    const model = useFilterTreeModel(() => props);
    const controls = treeControls(usePopupLayer());
    return () => FilterTreeChrome({ model: model.value, controls });
  },
  {
    name: "ElementFilterTreePresentation",
    props: treeProps,
  }
);

/** Preserve the canonical row contract without exposing versioned instance helpers. */
export const ElementFilterTree = /* @__PURE__ */ withProps(
  function ElementFilterTree<TRow>(
    props: FilterTreeBuilderProps<TRow>,
    context: Pick<SetupContext, "attrs">
  ) {
    return createVNode(ElementFilterTreePresentation, {
      ...context.attrs,
      ...props,
    });
  },
  treeProps
);
