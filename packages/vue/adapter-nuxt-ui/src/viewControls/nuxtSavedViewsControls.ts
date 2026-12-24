import {
  type DataTableClassNames,
  isComposingKey,
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  type ViewControlButtonProps,
} from "@adapttable/vue/adapter";
import UBadge from "@nuxt/ui/components/Badge.vue";
import UCard from "@nuxt/ui/components/Card.vue";
import { Fragment, h, normalizeClass, shallowRef } from "vue";

import { withNuxtHint } from "../controls/hint";
import NuxtButton from "../controls/NuxtButton.vue";
import NuxtInput from "../controls/NuxtInput.vue";
import NuxtManagedPopover from "../controls/NuxtManagedPopover";

function button({ attrs, label }: ViewControlButtonProps) {
  return h(NuxtButton, { attrs }, () => label);
}

/** Bind the trigger to the vendor's real semantic surface through its ref. */
export function createNuxtSavedViewsMenuSlots(): SavedViewsMenuSlots {
  const surface = shallowRef<HTMLElement | null>(null);
  const receive = (element: HTMLElement | null) => {
    surface.value = element;
  };
  return {
    Trigger: (control) =>
      button({
        ...control,
        attrs: { ...control.attrs, "aria-controls": surface.value?.id },
      }),
    Button: button,
    Input: ({ attrs, value, onChange }) => {
      const { class: className, ...inputAttrs } = attrs;
      return h(NuxtInput, {
        control: {
          attrs: inputAttrs,
          value,
          onChange,
          label:
            typeof attrs["aria-label"] === "string" ? attrs["aria-label"] : "",
        },
        className: normalizeClass(className),
      });
    },
    Error: ({ attrs, text }) =>
      h("div", { ...attrs, style: { color: "var(--ui-error)" } }, text),
    Panel: managedOverlayPanel((control) =>
      h(NuxtManagedPopover, {
        control,
        className: "adapttable-nuxt-views-popover",
        onElement: receive,
      })
    ),
  };
}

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
    color: control.danger ? "error" : "neutral",
  };
  const icon = () => control.icon;
  return h(Fragment, { key: control.key }, [
    withNuxtHint(
      { text: control.label, name: control.label, disabled },
      (hint) => h(NuxtButton, { attrs: { ...hint, ...own } }, icon)
    ),
  ]);
}

export function nuxtSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return {
    Surface: (props) =>
      h(
        UCard,
        {
          as: "section",
          "data-adapttable-part": props["data-adapttable-part"],
          class: props.className,
        },
        {
          header: () =>
            h(
              "h2",
              { "data-adapttable-part": "saved-views-title" },
              props.title
            ),
          default: () => props.children,
          ...(props.footer
            ? {
                footer: () =>
                  h("span", { "data-adapttable-part": "saved-views-footer" }, [
                    props.footer,
                  ]),
              }
            : {}),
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
                : withNuxtHint(
                    { text: props.applyLabel, name: props.viewName },
                    (hint) =>
                      h(
                        NuxtButton,
                        {
                          attrs: {
                            ...hint,
                            class: names().viewsItem,
                            onClick: props.onApply,
                          },
                        },
                        () => props.name
                      )
                  ),
              props.isDefault
                ? h(
                    UBadge,
                    {
                      color: "neutral",
                      variant: "subtle",
                      "data-adapttable-part": "saved-view-default",
                    },
                    () => props.defaultLabel
                  )
                : null,
              props.readOnly
                ? h(
                    UBadge,
                    {
                      color: "neutral",
                      variant: "soft",
                      "data-adapttable-part": "saved-view-readonly",
                    },
                    () => props.readOnlyLabel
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
              viewControl(control, names().viewsDelete, props.layout.control)
            )
          ),
        ]
      ),
    Input: (props) =>
      h(NuxtInput, {
        className: names().viewsInput,
        control: {
          attrs: {
            ref: props.ref,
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
          },
          value: props.value,
          label: props.label,
          onChange: props.onChange,
        },
      }),
    Empty: ({ message }) => h("p", message),
  };
}
