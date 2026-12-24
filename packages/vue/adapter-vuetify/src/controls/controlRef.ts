import type { Attrs, ElementRef } from "@adapttable/vue";
import { useElementRef } from "@adapttable/vue/adapter";

function isElementRef(value: unknown): value is ElementRef {
  return typeof value === "function";
}

/** Consume Vuetify's documented controlRef without querying or changing its DOM. */
export function useControlRef(
  element: () => HTMLElement | undefined,
  attrs: () => Attrs
): void {
  useElementRef(element, () => {
    const callback = attrs().ref;
    return isElementRef(callback) ? callback : undefined;
  });
}

/**
 * The native input of a field that Vuetify builds on its own text field, such
 * as a select or a date field. Those hand their `controlRef` on in development
 * builds only, so the input is read from the field's root element. A select
 * also holds a hidden input for the form it is in.
 */
export function nestedFieldInput(
  field: { readonly $el: unknown } | null
): HTMLInputElement | undefined {
  const root = field?.$el;
  if (!(root instanceof Element)) return undefined;
  return (
    root.querySelector<HTMLInputElement>('input:not([type="hidden"])') ??
    undefined
  );
}

export function controlAttrs(attrs: Attrs): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(([key]) => key !== "ref")
  );
}

/** v-model owns value updates; native input listeners must not request twice. */
export function valueControlAttrs(attrs: Attrs): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([key]) =>
        key !== "ref" &&
        key !== "value" &&
        key !== "onInput" &&
        key !== "onChange"
    )
  );
}
