<script setup lang="ts">
import { useElementClass } from "@adapttable/vue/adapter";
import { computed, shallowRef, useId } from "vue";
import { VDateInput } from "vuetify/components/VDateInput";
import { useDate } from "vuetify/framework";

import { dayFromText, textFromDay } from "./calendarDay";
import {
  nestedFieldInput,
  useControlRef,
  valueControlAttrs,
} from "./controlRef";

/**
 * Vuetify's date field over the `YYYY-MM-DD` text a filter or a cell editor
 * holds. The field shows the day in the reader's own format and opens
 * Vuetify's calendar; the text handed back is always `YYYY-MM-DD`.
 */
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** A class for the native field, beside the one the wrapper takes. */
  readonly inputClass?: string;
  /**
   * A cell editor's own keys and blur. Enter saves instead of opening the
   * calendar, Escape closes an open calendar before it cancels the edit, and
   * the edit ends only when focus leaves both the field and the calendar.
   */
  readonly editor?: {
    readonly onBlur: () => void;
    readonly onKeyDown: (event: KeyboardEvent) => void;
  };
}>();
const dates = useDate();
const input = shallowRef<InstanceType<typeof VDateInput> | null>(null);
const menu = shallowRef(false);
const menuId = useId();
let enterKey = false;

const day = computed<unknown>(() => {
  const local = dayFromText(props.value);
  return local ? dates.date(local) : null;
});
const invalid = computed(
  () =>
    props.attrs["aria-invalid"] === true ||
    props.attrs["aria-invalid"] === "true"
);
/** Whether focus stays with this field or with the calendar it opened. */
function owns(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const field: unknown = input.value?.$el;
  if (field instanceof Element && field.contains(target)) return true;
  return (
    target
      .closest("[data-adapttable-date-menu]")
      ?.getAttribute("data-adapttable-date-menu") === menuId
  );
}
const attrs = computed(() => {
  const forwarded = valueControlAttrs(props.attrs);
  const editor = props.editor;
  if (!editor) return forwarded;
  return {
    ...forwarded,
    onKeydownCapture: (event: KeyboardEvent) => {
      enterKey = event.key === "Enter";
    },
    onKeydown: (event: KeyboardEvent) => {
      enterKey = false;
      // Escape closes an open calendar; the next one cancels the edit.
      if (event.key === "Escape" && menu.value) return;
      if (!event.defaultPrevented) editor.onKeyDown(event);
    },
    onBlur: (event: FocusEvent) => {
      if (!owns(event.relatedTarget)) editor.onBlur();
    },
  };
});
const menuProps = computed(() => ({
  contentProps: {
    "data-adapttable-date-menu": menuId,
    onFocusout: (event: FocusEvent) => {
      // A closing calendar hands focus back to the field; only a calendar
      // that is still open can lose focus to the rest of the page.
      if (menu.value && !owns(event.relatedTarget)) props.editor?.onBlur();
    },
  },
}));
function setMenu(open: boolean): void {
  // Vuetify opens the calendar on Enter; in an editor Enter saves the cell.
  if (open && props.editor && enterKey) return;
  menu.value = open;
}
function change(value: unknown): void {
  if (value === null || value === undefined) {
    props.onChange("");
    return;
  }
  props.onChange(textFromDay(dates.toJsDate(value)));
}
useControlRef(
  () => nestedFieldInput(input.value),
  () => props.attrs
);
useElementClass(
  () => nestedFieldInput(input.value),
  () => props.inputClass
);
</script>

<template>
  <VDateInput
    ref="input"
    v-bind="attrs"
    :model-value="day"
    :menu="menu"
    :menu-props="menuProps"
    :error="invalid"
    prepend-icon=""
    prepend-inner-icon="$calendar"
    variant="outlined"
    density="compact"
    hide-details
    class="adapttable-vuetify-field"
    @update:model-value="change"
    @update:menu="setMenu"
  />
</template>
