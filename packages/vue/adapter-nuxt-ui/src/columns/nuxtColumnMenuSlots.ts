import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  managedOverlayPanel,
  mergeVueAttrs,
} from "@adapttable/vue/adapter";
import { h, normalizeClass, shallowRef } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";
import NuxtInput from "../controls/NuxtInput.vue";
import NuxtManagedPopover from "../controls/NuxtManagedPopover";
import NuxtSelect from "../controls/NuxtSelect.vue";

const glyphs = {
  grip: "⠿",
  visible: "◉",
  hidden: "○",
  more: "⋯",
  rename: "✎",
};
/** The button's glyph: the pin outline, or the kit's character. */
function glyph(icon: NonNullable<ColumnMenuButtonProps["icon"]>) {
  return icon === "pin"
    ? pinGlyph()
    : h("span", { "aria-hidden": true }, glyphs[icon]);
}
/** A pin outline at the caption's size. */
function pinGlyph() {
  return h(
    "svg",
    {
      "aria-hidden": "true",
      width: "1em",
      height: "1em",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [h("path", { d: "M8 3h8v6l2 3v2H6v-2l2-3V3ZM12 14v7" })]
  );
}
/** Nuxt UI's color and variant for the button's emphasis. */
function emphasis(control: ColumnMenuButtonProps) {
  if (
    control.variant === "primary" ||
    (control.icon === "pin" && control.attrs["aria-pressed"] === true)
  )
    return { color: "primary", variant: "solid" };
  return control.variant === "quiet" ? { variant: "ghost" } : {};
}
function button(control: ColumnMenuButtonProps) {
  return h(
    NuxtButton,
    {
      attrs: mergeVueAttrs(
        {
          "aria-label": control.label,
          title: control.label,
          ...emphasis(control),
          ...(control.compact ? { size: "xs" } : {}),
        },
        control.attrs
      ),
    },
    () => (control.icon ? glyph(control.icon) : control.label)
  );
}
function choice(
  control: Parameters<ColumnMenuSlots["Choice"]>[0],
  portal: boolean | HTMLElement
) {
  return h(NuxtSelect, {
    portal,
    control: {
      ...control,
      label:
        typeof control.attrs["aria-label"] === "string"
          ? control.attrs["aria-label"]
          : "",
    },
  });
}
export const nuxtColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: (control) => {
    const { class: className, ...attrs } = control.attrs;
    const label =
      typeof attrs["aria-label"] === "string" ? attrs["aria-label"] : "";
    return h(NuxtInput, {
      control: {
        attrs,
        value: control.value,
        onChange: control.onChange,
        label,
        type: attrs.type === "search" ? "search" : "text",
      },
      className: normalizeClass(className),
    });
  },
  Choice: (control) => choice(control, true),
  Panel: managedOverlayPanel((control) =>
    h(NuxtManagedPopover, {
      control,
      className: "adapttable-nuxt-column-popover",
    })
  ),
};

/** Adapt the vendor-owned surface ID through its public native-element ref. */
export function createNuxtColumnMenuSlots(
  container: () => HTMLElement | undefined
): ColumnMenuSlots {
  const surface = shallowRef<HTMLElement | null>(null);
  const receive = (element: HTMLElement | null) => {
    surface.value = element;
  };
  return {
    ...nuxtColumnMenuSlots,
    Choice: (control) => choice(control, container() ?? true),
    Trigger: (control) =>
      button({
        ...control,
        attrs: {
          ...control.attrs,
          "aria-controls": surface.value?.id,
        },
      }),
    Panel: managedOverlayPanel((control) =>
      h(NuxtManagedPopover, {
        control,
        onElement: receive,
        className: "adapttable-nuxt-column-popover",
      })
    ),
  };
}
