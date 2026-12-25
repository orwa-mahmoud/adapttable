import type { QInput, QInputProps } from "quasar";
import { computed, type ComputedRef, type ShallowRef, useId } from "vue";

import { quasarFieldAttrs, useQuasarControlRef } from "./controlAttrs";
import type { QuasarInputControl } from "./types";

/**
 * The attributes of a `QInput` over a table's text control, whose native field
 * the control's refs are given.
 *
 * @param input - The `QInput`.
 * @param props - The kit field's own props.
 */
export function useQuasarField(
  input: Readonly<ShallowRef<InstanceType<typeof QInput> | null>>,
  props: { readonly control: QuasarInputControl; readonly className?: string }
): ComputedRef<Record<string, unknown>> {
  const id = `adapttable-quasar-${useId()}`;
  useQuasarControlRef(
    () => input.value?.nativeEl ?? null,
    () => props.control.attrs,
    () => props.control.focusRef
  );
  return computed(() => {
    const {
      class: className,
      style,
      ...rest
    } = quasarFieldAttrs(props.control.attrs);
    return {
      for: id,
      ...rest,
      "aria-label": props.control.label,
      inputClass: [className, props.className],
      inputStyle: style as QInputProps["inputStyle"],
    };
  });
}
