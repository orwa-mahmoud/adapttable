import {
  isComposingKey,
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  type ViewControlButtonProps,
} from "@adapttable/vue/adapter";
import { Fragment, h } from "vue";
import { VCard, VCardText, VCardTitle } from "vuetify/components/VCard";
import { VChip } from "vuetify/components/VChip";
import { VSheet } from "vuetify/components/VSheet";

import VuetifyManagedPopover from "../columns/VuetifyManagedPopover.vue";
import { withVuetifyHint } from "../controls/hint";
import VuetifyButton from "../controls/VuetifyButton.vue";
import VuetifyInput from "../controls/VuetifyInput.vue";
import type { DataTableClassNames } from "../types";

function button({ attrs, label }: ViewControlButtonProps) {
  return h(VuetifyButton, { attrs, content: label });
}

export const vuetifySavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: button,
  Button: button,
  Input: ({ attrs, value, onChange }) =>
    h(VuetifyInput, { attrs, value, onChange }),
  Error: ({ attrs, text }) =>
    h(
      "div",
      { ...attrs, class: ["text-caption text-error", attrs.class] },
      text
    ),
  Panel: managedOverlayPanel((control) =>
    h(VuetifyManagedPopover, { control })
  ),
};

type RowProps = Parameters<SavedViewsPanelSlots["Row"]>[0];

/** One of a view's buttons, with its hint. */
function viewControl(
  control: RowProps["controls"][number],
  className: string | undefined,
  style: RowProps["layout"]["control"]
) {
  const disabled = !control.onPress;
  const own = {
    class: className,
    "aria-label": control.label,
    "aria-pressed": control.pressed,
    disabled,
    onClick: control.onPress,
    style,
    color: control.danger ? "error" : undefined,
    icon: true,
  };
  return h(Fragment, { key: control.key }, [
    withVuetifyHint(
      { text: control.label, name: control.label, disabled },
      (hint) =>
        h(VuetifyButton, { attrs: { ...hint, ...own }, content: control.icon })
    ),
  ]);
}

function row(props: RowProps, names: DataTableClassNames) {
  return h(
    VSheet,
    {
      key: props.viewName,
      class: names.viewsRow,
      "data-adapttable-part": props["data-adapttable-part"],
      style: props.layout.row,
    },
    () => [
      h(
        VSheet,
        {
          "data-adapttable-part": "saved-view-caption",
          style: props.layout.caption,
        },
        () => [
          props.isEditing
            ? props.name
            : withVuetifyHint(
                { text: props.applyLabel, name: props.viewName },
                (hint) =>
                  h(VuetifyButton, {
                    attrs: {
                      ...hint,
                      class: names.viewsItem,
                      onClick: props.onApply,
                    },
                    content: props.name,
                  })
              ),
          props.isDefault
            ? h(
                VChip,
                {
                  size: "small",
                  variant: "tonal",
                  "data-adapttable-part": "saved-view-default",
                },
                () => props.defaultLabel
              )
            : null,
          props.readOnly
            ? h(
                VChip,
                {
                  size: "small",
                  variant: "tonal",
                  "data-adapttable-part": "saved-view-readonly",
                },
                () => props.readOnlyLabel
              )
            : null,
        ]
      ),
      h(
        VSheet,
        {
          "data-adapttable-part": "saved-view-controls",
          style: props.layout.controls,
        },
        () =>
          props.controls.map((control) =>
            viewControl(control, names.viewsDelete, props.layout.control)
          )
      ),
    ]
  );
}

/** Paint the binding's ordered controls without recreating its view model. */
export function vuetifySavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (props) =>
      h(
        VCard,
        {
          tag: "section",
          "data-adapttable-part": props["data-adapttable-part"],
          class: props.className,
          variant: "outlined",
        },
        () => [
          h(
            VCardTitle,
            { tag: "h2", "data-adapttable-part": "saved-views-title" },
            () => props.title
          ),
          h(VCardText, {}, () => props.children),
          props.footer
            ? h(
                VCardText,
                { "data-adapttable-part": "saved-views-footer" },
                () => props.footer
              )
            : null,
        ]
      ),
    Row: (props) => row(props, names()),
    Input: (props) =>
      h(VuetifyInput, {
        attrs: {
          ref: props.ref,
          class: names().viewsInput,
          "aria-label": props.label,
          onKeydown: (event: KeyboardEvent): void => {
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
        },
        value: props.value,
        onChange: props.onChange,
      }),
    Empty: ({ message }) => h(VSheet, { tag: "p" }, () => message),
  };
}
