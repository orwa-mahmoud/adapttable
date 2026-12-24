import { isComposingKey } from "@adapttable/vue/adapter";
import type {
  SavedViewsMenuSlots,
  SavedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkManagedPanel } from "../controls/managedPanel";
import type { DataTableClassNames } from "../types";
import { arkNameInput } from "./nameInput";

export const arkSavedMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => arkButton(attrs, label),
  Button: ({ attrs, label }) => arkButton(attrs, label),
  // An empty field has no name to clear, so its Escape closes the menu.
  Input: (control) => arkNameInput(control, control.value !== ""),
  Panel: arkManagedPanel,
};

export function arkSavedPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (control) =>
      h(
        "section",
        {
          "data-adapttable-part": control["data-adapttable-part"],
          class: control.className,
        },
        [
          h(
            "h2",
            { "data-adapttable-part": "saved-views-title" },
            control.title
          ),
          control.children,
          control.footer
            ? h("span", { "data-adapttable-part": "saved-views-footer" }, [
                control.footer,
              ])
            : null,
        ]
      ),
    Row: (control) =>
      h(
        "div",
        {
          key: control.viewName,
          "data-adapttable-part": control["data-adapttable-part"],
          class: names().viewsRow,
          style: control.layout.row,
        },
        [
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-caption",
              style: control.layout.caption,
            },
            [
              control.isEditing
                ? control.name
                : arkButton(
                    {
                      title: control.applyLabel,
                      class: names().viewsItem,
                      onClick: control.onApply,
                    },
                    control.name
                  ),
              control.isDefault
                ? h(
                    "span",
                    { "data-adapttable-part": "saved-view-default" },
                    control.defaultLabel
                  )
                : null,
              control.readOnly
                ? h(
                    "span",
                    { "data-adapttable-part": "saved-view-readonly" },
                    control.readOnlyLabel
                  )
                : null,
            ]
          ),
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-controls",
              style: control.layout.controls,
            },
            control.controls.map((action) =>
              arkButton(
                {
                  key: action.key,
                  class: names().viewsDelete,
                  title: action.label,
                  "aria-label": action.label,
                  "aria-pressed": action.pressed,
                  disabled: !action.onPress,
                  onClick: action.onPress,
                  style: control.layout.control,
                },
                action.icon
              )
            )
          ),
        ]
      ),
    Input: (control) =>
      arkNameInput(
        {
          value: control.value,
          onChange: control.onChange,
          attrs: {
            ref: control.ref,
            class: names().viewsInput,
            "aria-label": control.label,
            onKeydown: (event: KeyboardEvent) => {
              // What stands around the field closes on the Escape after this one.
              if (event.key === "Escape") event.stopPropagation();
              if (isComposingKey(event)) return;
              if (event.key === "Enter") {
                event.preventDefault();
                control.onCommit();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                control.onCancel();
              }
            },
          },
        },
        true
      ),
    Empty: ({ message }) => h("p", message),
  };
}
