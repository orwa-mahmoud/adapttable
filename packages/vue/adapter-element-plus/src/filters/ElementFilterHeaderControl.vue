<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  FULLSCREEN_MODEL,
  useFeatureState,
  useFilterHeaderControl,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { ElPopover, ElSpace, type PopoverInstance } from "element-plus";
import { computed, h, shallowRef } from "vue";

import { elementButton } from "../controls/button";
import ElementCheckbox from "../controls/ElementCheckbox.vue";
import ElementInput from "../controls/ElementInput.vue";
import ElementSelect from "../controls/ElementSelect.vue";
import { elementValueField } from "../controls/valueField";

defineOptions({ name: "ElementFilterHeaderControl" });
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const active = useScopeActivity();
const fullscreen = useFeatureState(FULLSCREEN_MODEL);
const popover = shallowRef<PopoverInstance>();
const trigger = shallowRef<HTMLElement | null>(null);
const inheritedDirection = shallowRef<"ltr" | "rtl">();
const popupDirection = computed(() => props.dir ?? inheritedDirection.value);
const setTrigger = (element: HTMLElement | null) => {
  trigger.value = element;
};
const readInheritedDirection = () => {
  if (props.dir !== undefined || !trigger.value) return;
  const target = trigger.value;
  const direction =
    target.ownerDocument.defaultView?.getComputedStyle(target).direction;
  inheritedDirection.value =
    direction === "rtl" || direction === "ltr" ? direction : undefined;
};
const dismiss = (event: KeyboardEvent) => {
  if (
    event.key !== "Escape" ||
    event.defaultPrevented ||
    event.isComposing ||
    trigger.value?.getAttribute("aria-expanded") !== "true"
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  popover.value?.hide();
  if (active.value && trigger.value?.isConnected) trigger.value.focus();
};
const renderChoices = (control: Parameters<FilterHeaderSlots["Multi"]>[0]) =>
  control.options.map((option) =>
    h(ElementCheckbox, {
      key: option.value,
      label: option.label,
      labelVisible: true,
      checked: control.selected.includes(option.value),
      onChange: (checked) => control.onToggle(option.value, checked),
    })
  );
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(ElementInput, {
      type: "search",
      dir: props.dir,
      value: control.value,
      "data-adapttable-part": "filter-header-input",
      "aria-label": control.label,
      placeholder: control.placeholder,
      class: control.className,
      inputClass: control.className,
      onChange: control.onChange,
    }),
  Select: (control) =>
    h(ElementSelect, {
      value: control.value,
      dir: props.dir,
      options: control.options,
      "data-adapttable-part": "filter-header-input",
      "aria-label": control.label,
      class: control.className,
      onChange: control.onChange,
    }),
  // A calendar under a header cell mounts outside the scroll box, as the
  // checklist does, so a short table does not clip it.
  Range: (control) =>
    elementValueField(
      {
        value: control.value,
        type: control.type,
        dir: props.dir,
        "aria-label": control.label,
        onChange: control.onChange,
      },
      {
        teleported: true,
        appendTo: fullscreen.value?.container ?? undefined,
      }
    ),
  Multi: (control) =>
    h(
      ElPopover,
      {
        key: `${props.def.key}:${props.def.type}`,
        ref: popover,
        trigger: "click",
        role: "dialog",
        "aria-label": control.label,
        persistent: false,
        hideAfter: 0,
        teleported: true,
        appendTo: fullscreen.value?.container ?? "body",
        placement:
          popupDirection.value === "rtl" ? "bottom-end" : "bottom-start",
        popperStyle: { direction: popupDirection.value },
        onBeforeEnter: readInheritedDirection,
        width: "auto",
      },
      {
        reference: () =>
          elementButton(
            {
              ref: setTrigger,
              dir: props.dir,
              "data-adapttable-part": "filter-header-input",
              class: control.className,
              "aria-label": `${control.label}: ${control.summary}`,
              onKeydown: dismiss,
            },
            control.summary
          ),
        default: () =>
          h(
            ElSpace,
            {
              direction: "vertical",
              alignment: "start",
              role: "group",
              dir: popupDirection.value,
              "data-adapttable-part": "filter-header-menu",
              class: control.menuClassName,
              "aria-label": control.label,
              onKeydown: dismiss,
              style: { maxBlockSize: "14rem", overflow: "auto" },
            },
            {
              default: () => renderChoices(control),
            }
          ),
      }
    ),
};
const Render = () =>
  FilterHeaderControlChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template><Render /></template>
