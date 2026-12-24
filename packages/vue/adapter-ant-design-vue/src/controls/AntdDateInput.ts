import { isComposingKey, useElementRef } from "@adapttable/vue/adapter";
import { DatePicker } from "ant-design-vue";
import {
  type ComponentPublicInstance,
  computed,
  defineComponent,
  h,
  type PropType,
  shallowRef,
  type VNode,
} from "vue";

import { popupContainer } from "./popupContainer";

/** The text a filter, a saved view and the URL keep for a calendar day. */
const DAY_FORMAT = "YYYY-MM-DD";
const DAY_TEXT = /^\d{4}-\d{2}-\d{2}$/;

/** An attribute that belongs on the field the reader types in. */
function isFieldAttr(name: string): boolean {
  return name.startsWith("aria-") || name.startsWith("data-") || name === "dir";
}

/**
 * Ant Design Vue's date picker over a plain `YYYY-MM-DD` value: the text goes
 * in and comes out unchanged, and a value that is not a calendar day shows an
 * empty field.
 */
export const AntdDateInput = defineComponent(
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
    const control = shallowRef<ComponentPublicInstance>();
    const open = shallowRef(false);
    const input = computed((): HTMLInputElement | null => {
      const host: unknown = control.value?.$el;
      return host instanceof Element ? host.querySelector("input") : null;
    });
    useElementRef(
      () => input.value,
      () => props.inputRef
    );
    expose({ input, focus: () => input.value?.focus() });
    function openChange(next: boolean): void {
      open.value = next;
      props.onOpenChange?.(next);
    }
    // Escape closes the calendar alone: a panel around the field reads the
    // prevented default and stays open.
    function keydown(event: KeyboardEvent): void {
      if (event.key === "Escape" && open.value && !isComposingKey(event))
        event.preventDefault();
    }
    return () => {
      const entries = Object.entries(attrs);
      const fieldAttrs = Object.fromEntries(
        entries.filter(([name]) => isFieldAttr(name))
      );
      // The picker forwards no `aria-*` or `data-*` attribute, so its own
      // input is drawn with the ones the table names the field by.
      const inputRender = (own: Readonly<Record<string, unknown>>): VNode =>
        h("input", { ...own, ...fieldAttrs });
      return h(DatePicker, {
        ...Object.fromEntries(entries.filter(([name]) => !isFieldAttr(name))),
        ref: control,
        // As wide as the input it stands in for.
        style: [{ inlineSize: "100%" }, attrs.style],
        value: DAY_TEXT.test(props.value) ? props.value : undefined,
        valueFormat: DAY_FORMAT,
        disabled: props.disabled,
        getPopupContainer: popupContainer(
          props.teleported === true,
          props.appendTo
        ),
        inputRender,
        onKeydown: keydown,
        onOpenChange: openChange,
        "onUpdate:value": (value: unknown) =>
          props.onChange?.(typeof value === "string" ? value : ""),
      });
    };
  },
  {
    name: "AntdDateInput",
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
