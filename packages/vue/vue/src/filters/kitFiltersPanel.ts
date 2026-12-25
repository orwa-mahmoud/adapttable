/** The filter panel of a kit whose controls are its library's own. */
import { type Component, defineComponent, h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import { useDataTableClassNames } from "../classNamesContext";
import { useFeatureState } from "../featureState";
import { filterViewKey } from "../layout/modelChannels";
import type { DataTableClassNames } from "../tableAdapterContracts";
import { FilterPanelChrome, type FilterPanelSlots } from "./filterPanelChrome";
import { filterPanelButtonClass } from "./filterPanelTrigger";
import { type FilterWidget, filterWidgetComponent } from "./filterWidgets";

/** What a kit draws its filter panel with. @public */
export interface FiltersPanelKit {
  readonly button: (attrs: Attrs, content: VNodeChild) => VNodeChild;
  /** The funnel in the kit's icon element. */
  readonly icon: (attrs: Attrs) => VNodeChild;
  /** The caption of the Filters button; its text alone without it. */
  readonly caption?: (label: string) => VNodeChild;
  /** The mark that counts the filters set. */
  readonly count: (attrs: Attrs, count: () => number) => VNodeChild;
  /** The condition builder, given its props and `classNames`. */
  readonly Tree: Component;
  /** The popover, or the drawer when `modal`, given `FilterPanelSurfaceProps`. */
  readonly Surface: Component;
}

function panelSlots(
  names: () => DataTableClassNames,
  widgets: readonly FilterWidget[],
  kit: FiltersPanelKit
): FilterPanelSlots<unknown> {
  return {
    Trigger: (control) =>
      kit.button(
        {
          ...control.attrs,
          ref: control.triggerRef,
          class: names().filtersButton,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        },
        [
          kit.icon({
            "data-adapttable-part": "filters-icon",
            class: names().filtersIcon,
            "aria-hidden": "true",
          }),
          kit.caption ? kit.caption(control.label) : control.label,
          control.count
            ? kit.count(
                {
                  "data-adapttable-part": "filters-count",
                  class: names().filtersCount,
                },
                () => control.count
              )
            : null,
        ]
      ),
    Button: (control) =>
      kit.button(
        {
          "data-adapttable-part": control.part,
          class: filterPanelButtonClass(control.part, names()),
          disabled: control.disabled,
          onClick: control.onClick,
        },
        control.label
      ),
    Field: (field) =>
      h(filterWidgetComponent(field.def, field.registry, widgets), {
        ...field,
        classNames: names(),
      }),
    Tree: (tree) => h(kit.Tree, { ...tree, classNames: names() }),
    Popover: (surface) => h(kit.Surface, { ...surface, modal: false }),
    Drawer: (surface) =>
      h(kit.Surface, {
        ...surface,
        modal: true,
        backdropClassName: names().filtersBackdrop,
      }),
  };
}

/**
 * Build a kit's filter panel component: the Filters button and the popover or
 * drawer it opens.
 *
 * @param name - The component's name.
 * @param kit - The kit's own controls.
 * @returns The component, which takes the `widgets` it draws its fields with.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitFiltersPanel(name: string, kit: FiltersPanelKit) {
  return defineComponent(
    (props: { readonly widgets: readonly FilterWidget[] }) => {
      const names = useDataTableClassNames();
      const model = useFeatureState(filterViewKey<unknown>());
      const controls = panelSlots(() => names.value, props.widgets, kit);
      return () =>
        model.value
          ? FilterPanelChrome({
              model: model.value,
              controls,
              classNames: names.value,
            })
          : null;
    },
    { name, props: ["widgets"] }
  );
}
