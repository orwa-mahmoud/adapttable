import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  type FilterTreeSlots,
  useFilterTreeModel,
  withProps,
} from "@adapttable/vue/adapter";
import { BButton, BCollapse, BFormGroup } from "bootstrap-vue-next";
import {
  createVNode,
  defineComponent,
  h,
  type PropType,
  type SetupContext,
  type VNodeChild,
} from "vue";

import { bvnButton } from "../controls/button";
import BvnInput from "../controls/BvnInput.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import { useKitRelease } from "../overlays/kitRelease";

const label = (control: {
  readonly label: string;
  readonly labelClassName?: string;
}) =>
  h(
    "span",
    {
      class: control.labelClassName,
      "data-adapttable-part": "filter-label",
    },
    control.label
  );

type DisclosureControl = Parameters<
  FilterTreeSlots<VNodeChild>["Disclosure"]
>[0];

/** A filter group's toggle and the collapse that holds its children. */
const BvnDisclosure = defineComponent(
  (props: { control: DisclosureControl }) => {
    const release = useKitRelease();
    return () => {
      const control = props.control;
      return h(
        "div",
        { class: control.className, "data-adapttable-part": "filter-tree" },
        [
          h(
            BButton,
            {
              variant: "link",
              size: "sm",
              class: control.summaryClassName,
              "data-adapttable-part": "filter-tree-summary",
              "aria-expanded": control.expanded,
              onClick: () => control.onExpandedChange(!control.expanded),
            },
            { default: () => control.label }
          ),
          h(
            BCollapse,
            {
              modelValue: control.expanded && !release.releasing.value,
              lazy: true,
              unmountLazy: true,
              "onUpdate:modelValue": (expanded: boolean) => {
                if (expanded !== control.expanded)
                  control.onExpandedChange(expanded);
              },
              onShow: release.show,
              onHide: release.hide,
              onHidden: release.hidden,
            },
            { default: () => control.children }
          ),
        ]
      );
    };
  },
  {
    name: "BvnDisclosure",
    props: {
      control: { type: Object as PropType<DisclosureControl>, required: true },
    },
  }
);

const controls: FilterTreeSlots<VNodeChild> = {
  Select: (control) =>
    h(
      BFormGroup,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        label: () => label(control),
        default: () =>
          h(BvnSelect, {
            value: control.value,
            options: control.options,
            class: control.className,
            "aria-label": control.label,
            "data-adapttable-part": control.part,
            onChange: control.onChange,
          }),
      }
    ),
  Input: (control) =>
    h(
      BFormGroup,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        label: () => label(control),
        default: () =>
          h(BvnInput, {
            value: control.value,
            type: control.type,
            class: control.className,
            "aria-label": control.label,
            "data-adapttable-part": "filter-input",
            onChange: control.onChange,
          }),
      }
    ),
  Button: (control) =>
    bvnButton(
      {
        class: control.className,
        "data-adapttable-part": control.part,
        onClick: control.onClick,
      },
      control.label
    ),
  Disclosure: (control) => h(BvnDisclosure, { control }),
};

const treeProps = {
  defs: null,
  source: null,
  labels: null,
  registry: null,
  classNames: null,
  defaultExpanded: { type: Boolean, default: undefined },
} satisfies Record<keyof FilterTreeBuilderProps<unknown>, unknown>;

const BvnFilterTreePresentation = defineComponent(
  (props: FilterTreeBuilderProps<unknown>) => {
    const model = useFilterTreeModel(() => props);
    return () => FilterTreeChrome({ model: model.value, controls });
  },
  {
    name: "BvnFilterTreePresentation",
    props: treeProps,
  }
);

/** Preserve the canonical row contract without exposing versioned instance helpers. */
export const BvnFilterTree = /* @__PURE__ */ withProps(function BvnFilterTree<
  TRow,
>(props: FilterTreeBuilderProps<TRow>, context: Pick<SetupContext, "attrs">) {
  return createVNode(BvnFilterTreePresentation, {
    ...context.attrs,
    ...props,
  });
}, treeProps);
