import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  type FilterTreeSlots,
  useFilterTreeModel,
  withProps,
} from "@adapttable/vue/adapter";
import {
  createVNode,
  defineComponent,
  h,
  type SetupContext,
  type VNodeChild,
} from "vue";
import { VaCollapse } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { vuesticIcon } from "../controls/icon";
import { vuesticValueField } from "../controls/valueField";
import VuesticSelect from "../controls/VuesticSelect.vue";

/** A labelled field: the kit's input label above the control. */
function field(
  control: {
    readonly fieldClassName?: string;
    readonly labelClassName?: string;
    readonly label: string;
  },
  input: VNodeChild
) {
  return h(
    "div",
    { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
    [
      h(
        "span",
        {
          class: ["va-input-label", control.labelClassName],
          "data-adapttable-part": "filter-label",
          "aria-hidden": "true",
        },
        control.label
      ),
      input,
    ]
  );
}

const controls: FilterTreeSlots<VNodeChild> = {
  Select: (control) =>
    field(
      control,
      h(VuesticSelect, {
        value: control.value,
        options: control.options,
        class: control.className,
        "aria-label": control.label,
        "data-adapttable-part": control.part,
        onChange: control.onChange,
      })
    ),
  Input: (control) =>
    field(
      control,
      vuesticValueField({
        value: control.value,
        type: control.type,
        class: control.className,
        "aria-label": control.label,
        "data-adapttable-part": "filter-input",
        onChange: control.onChange,
      })
    ),
  Button: (control) =>
    vuesticButton(
      {
        class: control.className,
        "data-adapttable-part": control.part,
        onClick: control.onClick,
      },
      control.label
    ),
  Disclosure: (control) =>
    h(
      VaCollapse,
      {
        modelValue: control.expanded,
        stateful: false,
        class: control.className,
        "data-adapttable-part": "filter-tree",
        "onUpdate:modelValue": (value: unknown) =>
          control.onExpandedChange(value === true),
      },
      {
        "header-content": () =>
          h(
            "span",
            {
              class: ["va-collapse__header__text", control.summaryClassName],
              "data-adapttable-part": "filter-tree-summary",
            },
            control.label
          ),
        // The table draws its own glyph, so the panel needs no icon font.
        "expand-icon": () =>
          vuesticIcon(
            {
              "aria-hidden": "true",
              class: [
                "va-collapse__expand-icon",
                control.expanded
                  ? "va-collapse__expand-icon--expanded"
                  : "va-collapse__expand-icon--collapsed",
              ],
            },
            h(
              "svg",
              {
                viewBox: "0 0 24 24",
                width: "1em",
                height: "1em",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": 2,
              },
              [h("path", { d: "m6 9 6 6 6-6" })]
            )
          ),
        default: () => control.children,
      }
    ),
};

const treeProps = {
  defs: null,
  source: null,
  labels: null,
  registry: null,
  classNames: null,
  defaultExpanded: { type: Boolean, default: undefined },
} satisfies Record<keyof FilterTreeBuilderProps<unknown>, unknown>;

const VuesticFilterTreePresentation = defineComponent(
  (props: FilterTreeBuilderProps<unknown>) => {
    const model = useFilterTreeModel(() => props);
    return () => FilterTreeChrome({ model: model.value, controls });
  },
  {
    name: "VuesticFilterTreePresentation",
    props: treeProps,
  }
);

/** Preserve the canonical row contract without exposing versioned instance helpers. */
export const VuesticFilterTree = /* @__PURE__ */ withProps(
  function VuesticFilterTree<TRow>(
    props: FilterTreeBuilderProps<TRow>,
    context: Pick<SetupContext, "attrs">
  ) {
    return createVNode(VuesticFilterTreePresentation, {
      ...context.attrs,
      ...props,
    });
  },
  treeProps
);
