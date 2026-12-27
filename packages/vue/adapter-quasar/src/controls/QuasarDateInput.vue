<script setup lang="ts">
import { QDate, QIcon, QInput, type QInputProps, QPopupProxy } from "quasar";
import { computed, shallowRef, useId, watch } from "vue";

import { isCalendarDay } from "./calendarDay";
import { quasarFieldAttrs, useQuasarControlRef } from "./controlAttrs";
import type { QuasarInputControl } from "./types";

/**
 * Quasar's date field over the `YYYY-MM-DD` text a filter or a cell editor
 * holds: a masked `QInput` with `QDate` in a `QPopupProxy`. The field and the
 * calendar share that text, so no date is converted on the way.
 */
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: QuasarInputControl;
  className?: string;
  /** Told when the calendar opens and closes, so an editor can hold its keys. */
  onPopup?: (open: boolean) => void;
}>();
/** The calendar's own icon, as a path Quasar draws without an icon font. */
const CALENDAR_ICON =
  "M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zm-2 8h14v10H5V10z";
/**
 * Focus stays in the field while the calendar is used: the proxy hands these
 * to the menu or dialog it opens, and a press on the icon or the calendar is
 * kept from moving focus. An editor would take a blur for the end of the edit.
 */
const POPUP_FOCUS = { noFocus: true, noRefocus: true };
const input = shallowRef<InstanceType<typeof QInput> | null>(null);
const popup = shallowRef<InstanceType<typeof QPopupProxy> | null>(null);
const id = `adapttable-quasar-${useId()}`;
const attrs = computed(() => {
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
useQuasarControlRef(
  () => input.value?.nativeEl ?? null,
  () => props.control.attrs,
  () => props.control.focusRef
);
/** What the field shows: the held day, or one still being typed. */
const text = shallowRef(props.control.value);
watch(
  () => props.control.value,
  (next) => {
    text.value = next;
  }
);
function typed(next: unknown): void {
  const value = typeof next === "string" ? next : "";
  text.value = value;
  // An unfinished day stays in the field; only a whole one, or none, is
  // handed on.
  if (value === "" || isCalendarDay(value)) props.control.onChange(value);
}
/** Leaving the field drops a day that was never finished. */
function settle(): void {
  text.value = props.control.value;
}
function picked(next: unknown): void {
  const value = typeof next === "string" ? next : "";
  text.value = value;
  props.control.onChange(value);
  popup.value?.hide();
}
</script>

<template>
  <QInput
    ref="input"
    v-bind="attrs"
    :model-value="text"
    type="text"
    mask="####-##-##"
    outlined
    dense
    hide-bottom-space
    @update:model-value="typed"
    @blur="settle"
  >
    <template #append>
      <span class="cursor-pointer" aria-hidden="true" @mousedown.prevent>
        <QIcon :name="CALENDAR_ICON" />
        <QPopupProxy
          ref="popup"
          v-bind="POPUP_FOCUS"
          @before-show="onPopup?.(true)"
          @before-hide="onPopup?.(false)"
        >
          <div @mousedown.prevent>
            <QDate
              :model-value="control.value"
              mask="YYYY-MM-DD"
              minimal
              @update:model-value="picked"
            />
          </div>
        </QPopupProxy>
      </span>
    </template>
  </QInput>
</template>
