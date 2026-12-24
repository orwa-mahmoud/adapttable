import {
  isComposingKey,
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { h } from "vue";

import { BvnColumnMenuPanel } from "../columns/BvnColumnMenuPanel";
import { bvnButton } from "../controls/button";
import BvnInput from "../controls/BvnInput.vue";
import { withBvnHint } from "../controls/hint";
import { BvnCard } from "../presentation/BvnCard";
import type { DataTableClassNames } from "../types";
export const bvnSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => bvnButton(attrs, label),
  Button: ({ attrs, label }) => bvnButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(BvnInput, { ...attrs, value, onChange }),
  Panel: managedOverlayPanel((control) =>
    h(BvnColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function bvnSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (props) =>
      h(
        BvnCard,
        {
          attrs: {
            "data-adapttable-part": props["data-adapttable-part"],
            class: props.className,
          },
        },
        {
          default: () => [
            h(
              "h2",
              {
                class: "card-title h6",
                "data-adapttable-part": "saved-views-title",
              },
              props.title
            ),
            props.children,
            props.footer
              ? h("span", { "data-adapttable-part": "saved-views-footer" }, [
                  props.footer,
                ])
              : null,
          ],
        }
      ),
    Row: (props) =>
      h(
        "div",
        {
          key: props.viewName,
          class: names().viewsRow,
          "data-adapttable-part": props["data-adapttable-part"],
          style: props.layout.row,
        },
        [
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-caption",
              style: props.layout.caption,
            },
            [
              props.isEditing
                ? props.name
                : withBvnHint(
                    { text: props.applyLabel, name: props.viewName },
                    (hint) =>
                      bvnButton(
                        {
                          ...hint,
                          type: "button",
                          class: names().viewsItem,
                          onClick: props.onApply,
                        },
                        [props.name]
                      )
                  ),
              props.isDefault
                ? h(
                    BBadge,
                    {
                      variant: "primary",
                      "data-adapttable-part": "saved-view-default",
                    },
                    { default: () => props.defaultLabel }
                  )
                : null,
              props.readOnly
                ? h(
                    BBadge,
                    {
                      variant: "secondary",
                      "data-adapttable-part": "saved-view-readonly",
                    },
                    { default: () => props.readOnlyLabel }
                  )
                : null,
            ]
          ),
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-controls",
              style: props.layout.controls,
            },
            props.controls.map((control) =>
              withBvnHint(
                {
                  key: control.key,
                  text: control.label,
                  name: control.label,
                  disabled: !control.onPress,
                },
                (hint) =>
                  bvnButton(
                    {
                      ...hint,
                      type: "button",
                      class: names().viewsDelete,
                      "aria-label": control.label,
                      "aria-pressed": control.pressed,
                      disabled: !control.onPress,
                      onClick: control.onPress,
                      style: props.layout.control,
                    },
                    [control.icon]
                  )
              )
            )
          ),
        ]
      ),
    Input: (props) =>
      h(BvnInput, {
        inputRef: (element) => {
          if (element instanceof HTMLInputElement || element === null)
            props.ref(element);
        },
        class: names().viewsInput,
        "aria-label": props.label,
        value: props.value,
        onChange: props.onChange,
        onKeydown: (event: KeyboardEvent) => {
          // What stands around the field closes on the Escape after this one.
          if (event.key === "Escape") event.stopPropagation();
          if (isComposingKey(event)) return;
          if (event.key === "Enter") {
            event.preventDefault();
            props.onCommit();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            props.onCancel();
          }
        },
      }),
    Empty: ({ message }) => h("p", message),
  };
}
