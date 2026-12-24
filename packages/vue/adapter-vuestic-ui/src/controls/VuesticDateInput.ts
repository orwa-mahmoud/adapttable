import {
  isComposingKey,
  scheduleTick,
  useElementRef,
} from "@adapttable/vue/adapter";
import { computed, defineComponent, h, type PropType, shallowRef } from "vue";
import { VaDateInput } from "vuestic-ui";

import { useNativeAttrs } from "./nativeAttrs";

/** The attributes `VaDateInput` takes itself; the rest name its native field. */
const KIT_ATTRS: ReadonlySet<string> = new Set([
  "class",
  "style",
  "onFocus",
  "onBlur",
]);

/** The text a filter, a saved view and the URL keep for a calendar day. */
const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The local calendar day a `YYYY-MM-DD` text names, and an invalid date for
 * any other text. The day is built from its parts: parsing the text as a
 * timestamp reads it as UTC, which is the day before in a zone behind it.
 */
export function parseDay(text: string): Date {
  const parts = DAY_TEXT.exec(text);
  if (!parts) return new Date(Number.NaN);
  const month = Number(parts[2]) - 1;
  const day = Number(parts[3]);
  const date = new Date(0);
  date.setFullYear(Number(parts[1]), month, day);
  date.setHours(0, 0, 0, 0);
  return date.getMonth() === month && date.getDate() === day
    ? date
    : new Date(Number.NaN);
}

/** A date's local calendar day as `YYYY-MM-DD`, and no text for an invalid date. */
export function dayText(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Vuestic UI's date input over a plain `YYYY-MM-DD` value: the text goes in
 * and comes out unchanged, and a value that is not a calendar day shows an
 * empty field.
 */
export const VuesticDateInput = defineComponent(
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
    const open = shallowRef(false);
    const input = computed(
      (): HTMLInputElement | null => host.value?.querySelector("input") ?? null
    );
    useElementRef(
      () => input.value,
      () => props.inputRef
    );
    /** The attributes that belong to the kit's date input, or to its field. */
    const attrsOf = (owner: "kit" | "field") =>
      Object.fromEntries(
        Object.entries(attrs).filter(
          ([name]) => KIT_ATTRS.has(name) === (owner === "kit")
        )
      );
    // Vuestic UI's date input puts its attributes on its wrapper only.
    useNativeAttrs(
      () => input.value,
      () => attrsOf("field")
    );
    expose({ input, focus: () => input.value?.focus() });
    function openChange(next: boolean): void {
      if (open.value === next) return;
      open.value = next;
      props.onOpenChange?.(next);
      if (next) return;
      // The calendar takes focus while it is open. When it closes with focus
      // left nowhere, the field takes it back.
      scheduleTick(() => {
        const field = input.value;
        const focused = field?.ownerDocument.activeElement;
        if (field && (!focused || focused === field.ownerDocument.body))
          field.focus();
      });
    }
    // Escape closes the calendar alone, so a panel around the field stays open.
    function keydown(event: KeyboardEvent): void {
      if (event.key !== "Escape" || !open.value || isComposingKey(event))
        return;
      event.stopPropagation();
      openChange(false);
      input.value?.focus();
    }
    // A picked day arrives as text and a typed one as a date.
    function valueText(value: unknown): string {
      if (value instanceof Date) return dayText(value);
      return typeof value === "string" ? value : "";
    }
    function change(value: unknown): void {
      props.onChange?.(valueText(value));
    }
    function teleportTarget(): HTMLElement | string | undefined {
      return props.teleported === true
        ? props.appendTo
        : (host.value ?? undefined);
    }
    // The wrapper has no box of its own. It finds the native input, and it
    // holds the calendar beside the field unless the caller mounts it elsewhere.
    return () => {
      const teleport = teleportTarget();
      return h(
        "span",
        {
          ref: host,
          style: { display: "contents" },
          onKeydownCapture: keydown,
        },
        [
          h(VaDateInput, {
            ...attrsOf("kit"),
            modelValue: DAY_TEXT.test(props.value) ? props.value : undefined,
            parseDate: parseDay,
            formatDate: dayText,
            formatValue: valueText,
            manualInput: true,
            disabled: props.disabled === true,
            isOpen: open.value,
            ...(teleport === undefined ? {} : { teleport }),
            "onUpdate:isOpen": openChange,
            "onUpdate:modelValue": change,
          }),
        ]
      );
    };
  },
  {
    name: "VuesticDateInput",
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
