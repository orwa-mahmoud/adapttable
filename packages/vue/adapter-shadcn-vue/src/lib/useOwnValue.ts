import { computed, type ComputedRef, type HTMLAttributes, ref } from "vue";

/** The props of a text field that keeps its own value while its host has none. */
export interface OwnValueProps {
  elementRef?: (element: Element | null) => void;
  defaultValue?: string | number;
  modelValue?: string | number;
  class?: NonNullable<HTMLAttributes["class"]>;
}

/**
 * The value of a text field that keeps its own while its host holds none.
 *
 * @param props - The value the host holds, and the one the field starts with.
 * @param emit - Tells the host what was typed.
 * @returns The value to show, and the field's input listener.
 */
export function useOwnValue(
  props: Readonly<Pick<OwnValueProps, "defaultValue" | "modelValue">>,
  emit: (value: string) => void
): {
  readonly value: ComputedRef<string | number>;
  readonly onInput: (event: Event) => void;
} {
  const own = ref(props.defaultValue ?? "");
  const value = computed(() => props.modelValue ?? own.value);
  return {
    value,
    onInput: (event) => {
      const field = event.currentTarget;
      if (!(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement
      ))
        return;
      const typed = field.value;
      if (props.modelValue === undefined) own.value = typed;
      emit(typed);
      // Keep a controlled field truthful when its host declines the request.
      field.value = String(value.value);
    },
  };
}
