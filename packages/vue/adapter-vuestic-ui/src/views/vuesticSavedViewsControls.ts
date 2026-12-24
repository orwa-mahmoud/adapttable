import {
  isComposingKey,
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaChip } from "vuestic-ui";

import { VuesticColumnMenuPanel } from "../columns/VuesticColumnMenuPanel";
import { vuesticButton } from "../controls/button";
import { withVuesticHint } from "../controls/hint";
import VuesticInput from "../controls/VuesticInput.vue";
import { VuesticCard } from "../presentation/VuesticCard";
import type { DataTableClassNames } from "../types";
export const vuesticSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => vuesticButton(attrs, label),
  Button: ({ attrs, label }) => vuesticButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(VuesticInput, { ...attrs, value, onChange }),
  Panel: managedOverlayPanel((control) =>
    h(VuesticColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function vuesticSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (props) =>
      h(
        VuesticCard,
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
              { "data-adapttable-part": "saved-views-title" },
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
                : withVuesticHint(
                    { text: props.applyLabel, name: props.viewName },
                    (hint) =>
                      vuesticButton(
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
                    VaChip,
                    {
                      size: "small",
                      outline: true,
                      "data-adapttable-part": "saved-view-default",
                    },
                    { default: () => props.defaultLabel }
                  )
                : null,
              props.readOnly
                ? h(
                    VaChip,
                    {
                      size: "small",
                      outline: true,
                      color: "secondary",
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
              withVuesticHint(
                {
                  key: control.key,
                  text: control.label,
                  name: control.label,
                  disabled: !control.onPress,
                },
                (hint) =>
                  vuesticButton(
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
      h(VuesticInput, {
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
