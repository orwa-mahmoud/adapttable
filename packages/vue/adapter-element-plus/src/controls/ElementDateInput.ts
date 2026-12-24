import { useElementRef } from "@adapttable/vue/adapter";
import { ElDatePicker } from "element-plus";
import {
  computed,
  defineComponent,
  h,
  onMounted,
  onUpdated,
  type PropType,
  shallowRef,
} from "vue";

/** The text a filter, a saved view and the URL keep for a calendar day. */
const DAY_FORMAT = "YYYY-MM-DD";
const DAY_TEXT = /^\d{4}-\d{2}-\d{2}$/;

/** An attribute that belongs on the field the reader types in. */
function isFieldAttr(name: string): boolean {
  return name.startsWith("aria-") || name.startsWith("data-") || name === "dir";
}

/**
 * Element Plus's date picker over a plain `YYYY-MM-DD` value: the text goes in
 * and comes out unchanged, and a value that is not a calendar day shows an
 * empty field.
 */
export const ElementDateInput = defineComponent(
  (
    props: {
      readonly value: string;
      readonly disabled?: boolean;
      readonly teleported?: boolean;
      readonly appendTo?: HTMLElement | string;
      readonly inputRef?: (element: HTMLInputElement | null) => void;
      readonly onChange?: (value: string) => void;
      readonly onOpenChange?: (open: boolean) => void;
    },
    { attrs, expose }
  ) => {
    const host = shallowRef<HTMLElement | null>(null);
    const input = computed(
      (): HTMLInputElement | null => host.value?.querySelector("input") ?? null
    );
    useElementRef(
      () => input.value,
      () => props.inputRef
    );
    expose({ input, focus: () => input.value?.focus() });
    // The picker passes its own input a label and an id only, so the names
    // the table gives the field are kept on the native input directly.
    let named: string[] = [];
    function nameField(): void {
      const field = input.value;
      if (!field) return;
      const next = Object.entries(attrs).filter(
        ([name, value]) => isFieldAttr(name) && value != null
      );
      const names = next.map(([name]) => name);
      for (const name of named)
        if (!names.includes(name)) field.removeAttribute(name);
      for (const [name, value] of next) field.setAttribute(name, String(value));
      named = names;
    }
    onMounted(nameField);
    onUpdated(nameField);
    return () => {
      const label = attrs["aria-label"];
      // The wrapper has no box of its own. It finds the native input, and it
      // holds the calendar beside the field unless the caller mounts it elsewhere.
      return h("span", { ref: host, style: { display: "contents" } }, [
        h(ElDatePicker, {
          ...Object.fromEntries(
            Object.entries(attrs).filter(([name]) => !isFieldAttr(name))
          ),
          type: "date",
          modelValue: DAY_TEXT.test(props.value) ? props.value : "",
          valueFormat: DAY_FORMAT,
          // Never left open: a disabled `ElForm` around the table would fill it.
          disabled: props.disabled === true,
          ariaLabel: typeof label === "string" ? label : undefined,
          // As wide as the input it stands in for.
          style: [{ "--el-date-editor-width": "100%" }, attrs.style],
          appendTo:
            props.teleported === true
              ? props.appendTo
              : (host.value ?? undefined),
          "onUpdate:modelValue": (value: unknown) =>
            props.onChange?.(typeof value === "string" ? value : ""),
          onVisibleChange: (open: boolean) => props.onOpenChange?.(open),
        }),
      ]);
    };
  },
  {
    name: "ElementDateInput",
    inheritAttrs: false,
    props: {
      value: { type: String, required: true },
      disabled: { type: Boolean, default: false },
      teleported: { type: Boolean, default: false },
      appendTo: {
        type: [String, Object] as PropType<HTMLElement | string | undefined>,
        default: undefined,
      },
      inputRef: {
        type: Function as PropType<
          ((element: HTMLInputElement | null) => void) | undefined
        >,
        default: undefined,
      },
      onChange: {
        type: Function as PropType<((value: string) => void) | undefined>,
        default: undefined,
      },
      onOpenChange: {
        type: Function as PropType<((open: boolean) => void) | undefined>,
        default: undefined,
      },
    },
  }
);
