import {
  type DataTableClassNames,
  savedViewNameKeys,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useManagedPanel } from "../columns/ManagedPanel";
import { shadcnInput } from "../controls";
import { withShadcnHint } from "../lib/hint";
import { shadcnAction } from "../tableControls";

export function useShadcnSavedMenuSlots(): SavedViewsMenuSlots {
  return {
    Trigger: ({ attrs, label }) => shadcnAction(attrs, label),
    Button: ({ attrs, label }) => shadcnAction(attrs, label),
    Input: shadcnInput,
    Error: ({ attrs, text }) =>
      h(
        "div",
        { ...attrs, class: ["text-xs text-destructive", attrs.class] },
        text
      ),
    Panel: useManagedPanel(),
  };
}

export function shadcnSavedPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (control) =>
      h(
        "section",
        {
          "data-adapttable-part": control["data-adapttable-part"],
          class: [
            "space-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground",
            control.className,
          ],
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
          class: [
            "gap-2 rounded-md border border-border p-2",
            names().viewsRow,
          ],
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
                : withShadcnHint(
                    { text: control.applyLabel, name: control.viewName },
                    (hint) =>
                      shadcnAction(
                        {
                          ...hint,
                          class: names().viewsItem,
                          onClick: control.onApply,
                        },
                        control.name
                      )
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
              withShadcnHint(
                {
                  key: action.key,
                  text: action.label,
                  name: action.label,
                  disabled: !action.onPress,
                },
                (hint) =>
                  shadcnAction(
                    {
                      ...hint,
                      class: names().viewsDelete,
                      "aria-label": action.label,
                      "aria-pressed": action.pressed,
                      disabled: !action.onPress,
                      onClick: action.onPress,
                      style: control.layout.control,
                    },
                    action.icon
                  )
              )
            )
          ),
        ]
      ),
    Input: (control) =>
      shadcnInput({
        value: control.value,
        onChange: control.onChange,
        attrs: {
          ref: control.ref,
          class: names().viewsInput,
          "aria-label": control.label,
          onKeydown: savedViewNameKeys(control),
        },
      }),
    Empty: ({ message }) => h("p", message),
  };
}
