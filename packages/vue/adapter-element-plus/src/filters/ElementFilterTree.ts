import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  type FilterTreeSlots,
  useFilterTreeModel,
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
import { type PopupLayer, usePopupLayer } from "../controls/teleported";
import { elementValueField } from "../controls/valueField";

const treeControls = (
  layer: () => PopupLayer
): FilterTreeSlots<VNodeChild> => ({
  Select: (control) =>
    h(
      ElFormItem,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        label: () =>
          h(
            ElText,
            {
              class: control.labelClassName,
              "data-adapttable-part": "filter-label",
            },
            { default: () => control.label }
          ),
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
        label: () =>
          h(
            ElText,
            {
              class: control.labelClassName,
              "data-adapttable-part": "filter-label",
            },
            { default: () => control.label }
          ),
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
                h(
                  ElText,
                  {
                    class: control.summaryClassName,
                    "data-adapttable-part": "filter-tree-summary",
                  },
                  { default: () => control.label }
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
