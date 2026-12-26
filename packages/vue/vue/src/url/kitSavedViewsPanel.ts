/** The saved views panel every kit exports, drawn with the kit's own controls. */
import { defineComponent, h } from "vue";

import type { DataTableClassNames } from "../tableAdapterContracts";
import {
  SavedViewsPanelChrome,
  type SavedViewsPanelChromeProps,
  type SavedViewsPanelSlots,
} from "./SavedViewsPanelChrome";

/** The class names a kit's panel slots read. @public */
export type SavedViewsPanelClassNames = Pick<
  DataTableClassNames,
  "viewsRow" | "viewsItem" | "viewsDelete" | "viewsInput"
>;

/** What a kit's saved views panel takes: the panel's props and class names. @public */
export interface KitSavedViewsPanelProps extends Omit<
  SavedViewsPanelChromeProps,
  "slots"
> {
  readonly classNames?: DataTableClassNames;
}

/**
 * Build a kit's `SavedViewsPanel` component.
 *
 * @typeParam TProps - The props the kit names for its component.
 * @param slotsOf - The kit's slots, given the panel's class names.
 * @param name - The component's name.
 * @returns The component.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitSavedViewsPanel<
  TProps extends KitSavedViewsPanelProps,
>(
  slotsOf: (names: () => SavedViewsPanelClassNames) => SavedViewsPanelSlots,
  name = "SavedViewsPanel"
) {
  return defineComponent(
    (props: TProps) => {
      const slots = slotsOf(() => props.classNames ?? {});
      return () => {
        const { classNames, ...panel }: KitSavedViewsPanelProps = props;
        return h(SavedViewsPanelChrome, {
          ...panel,
          className: [panel.className, classNames?.viewsPanel]
            .filter(Boolean)
            .join(" "),
          slots,
        });
      };
    },
    {
      name,
      props: [
        "views",
        "onApply",
        "onRename",
        "onMove",
        "onSetDefault",
        "onRemove",
        "labels",
        "footer",
        "error",
        "className",
        "classNames",
      ],
    }
  );
}
