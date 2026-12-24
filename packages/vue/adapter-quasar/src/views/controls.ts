import {
  type DataTableClassNames,
  isComposingKey,
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { QBadge, QCard, QCardSection } from "quasar";
import { h } from "vue";

import { QuasarColumnPanel } from "../columns/QuasarColumnPanel";
import { quasarHint } from "../controls/hint";
import QuasarButton from "../controls/QuasarButton.vue";
import { QuasarViewInput } from "./QuasarViewInput";

export const quasarSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => h(QuasarButton, { attrs, label }),
  Button: ({ attrs, label }) =>
    h(QuasarButton, {
      attrs: {
        ...attrs,
        autofocus: attrs["data-adapttable-part"] === "views-item" || undefined,
      },
      label,
    }),
  Input: (control) =>
    h(QuasarViewInput, {
      control: {
        ...control,
        label:
          typeof control.attrs["aria-label"] === "string"
            ? control.attrs["aria-label"]
            : "",
        attrs: { ...control.attrs, autofocus: true },
      },
    }),
  Error: ({ attrs, text }) =>
    h(
      "div",
      { ...attrs, class: ["text-caption text-negative", attrs.class] },
      text
    ),
  Panel: managedOverlayPanel((control) => h(QuasarColumnPanel, { control })),
};

type Row = Parameters<SavedViewsPanelSlots["Row"]>[0];
function caption(control: Row, names: DataTableClassNames) {
  return h(
    "div",
    {
      "data-adapttable-part": "saved-view-caption",
      style: control.layout.caption,
    },
    [
      control.isEditing ? control.name : applyButton(control, names),
      control.isDefault
        ? h(
            QBadge,
            { "data-adapttable-part": "saved-view-default" },
            () => control.defaultLabel
          )
        : null,
      control.readOnly
        ? h(
            QBadge,
            {
              "data-adapttable-part": "saved-view-readonly",
              outline: true,
              textColor: "primary",
            },
            () => control.readOnlyLabel
          )
        : null,
    ]
  );
}
function applyButton(control: Row, names: DataTableClassNames) {
  const hint = quasarHint({ text: control.applyLabel, name: control.viewName });
  return h(
    QuasarButton,
    {
      attrs: {
        ...hint.attrs,
        class: names.viewsItem,
        onClick: control.onApply,
      },
    },
    () => [control.name, hint.tooltip]
  );
}
function buttons(control: Row, names: DataTableClassNames) {
  return h(
    "div",
    {
      "data-adapttable-part": "saved-view-controls",
      style: control.layout.controls,
    },
    control.controls.map((action) => {
      const hint = quasarHint({
        text: action.label,
        name: action.label,
        disabled: !action.onPress,
      });
      return h(
        QuasarButton,
        {
          attrs: {
            ...hint.attrs,
            key: action.key,
            class: names.viewsDelete,
            "aria-label": action.label,
            "aria-pressed": action.pressed,
            disabled: !action.onPress,
            onClick: action.onPress,
            style: control.layout.control,
          },
        },
        () => [action.icon, hint.tooltip]
      );
    })
  );
}
export function quasarSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (control) =>
      h(
        QCard,
        {
          tag: "section",
          "data-adapttable-part": control["data-adapttable-part"],
          class: ["adapttable-quasar-views-panel", control.className],
        },
        () => [
          h(QCardSection, {}, () =>
            h(
              "h2",
              { "data-adapttable-part": "saved-views-title" },
              control.title
            )
          ),
          control.children,
          control.footer
            ? h(
                QCardSection,
                { "data-adapttable-part": "saved-views-footer" },
                () => control.footer
              )
            : null,
        ]
      ),
    Row: (control) =>
      h(
        QCardSection,
        {
          key: control.viewName,
          "data-adapttable-part": control["data-adapttable-part"],
          class: names().viewsRow,
          style: control.layout.row,
        },
        () => [caption(control, names()), buttons(control, names())]
      ),
    Input: (control) =>
      h(QuasarViewInput, {
        control: {
          value: control.value,
          onChange: control.onChange,
          label: control.label,
          attrs: {
            ref: control.ref,
            class: names().viewsInput,
            "data-adapttable-part": "saved-view-rename-input",
            onKeydown: (event: KeyboardEvent) => {
              // What stands around the field closes on the Escape after this one.
              if (event.key === "Escape") event.stopPropagation();
              if (isComposingKey(event)) return;
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                control.onCommit();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                control.onCancel();
              }
            },
          },
        },
      }),
    Empty: ({ message }) => h(QCardSection, {}, () => message),
  };
}
