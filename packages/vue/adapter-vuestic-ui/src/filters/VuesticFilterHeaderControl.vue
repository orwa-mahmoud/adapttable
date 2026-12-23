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
import { computed, Fragment, h, shallowRef, watch } from "vue";
import { VaDropdownContent } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { vuesticValueField } from "../controls/valueField";
import VuesticCheckbox from "../controls/VuesticCheckbox.vue";
import VuesticInput from "../controls/VuesticInput.vue";
import VuesticSelect from "../controls/VuesticSelect.vue";
import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";

defineOptions({ name: "VuesticFilterHeaderControl" });
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const active = useScopeActivity();
const fullscreen = useFeatureState(FULLSCREEN_MODEL);
const open = shallowRef(false);
// A different definition is a different control, so its popup starts closed.
watch(
  () => `${props.def.key}:${props.def.type}`,
  () => {
    open.value = false;
  }
);
// A cached control that leaves closes its popup, so it comes back closed.
watch(active, (isActive) => {
  if (!isActive) open.value = false;
});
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
    handledInside(event) ||
    event.isComposing ||
    trigger.value?.getAttribute("aria-expanded") !== "true"
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  open.value = false;
  if (active.value && trigger.value?.isConnected) trigger.value.focus();
};
const renderChoices = (control: Parameters<FilterHeaderSlots["Multi"]>[0]) =>
  control.options.map((option) =>
    h(VuesticCheckbox, {
      key: option.value,
      label: option.label,
      labelVisible: true,
      checked: control.selected.includes(option.value),
      onChange: (checked) => control.onToggle(option.value, checked),
    })
  );
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(VuesticInput, {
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
    h(VuesticSelect, {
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
    vuesticValueField(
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
    h(Fragment, { key: `${props.def.key}:${props.def.type}` }, [
      vuesticButton(
        {
          ref: setTrigger,
          dir: props.dir,
          "data-adapttable-part": "filter-header-input",
          class: control.className,
          "aria-label": `${control.label}: ${control.summary}`,
          "aria-haspopup": "dialog",
          "aria-expanded": open.value,
          onClick: () => {
            // Each opening follows the trigger's direction as it is now.
            if (!open.value) readInheritedDirection();
            open.value = !open.value;
          },
          onKeydown: dismiss,
        },
        control.summary
      ),
      h(
        VuesticAnchoredPopover,
        {
          open: open.value,
          anchor: trigger.value,
          container: fullscreen.value?.container ?? undefined,
          placement: "bottom-start",
          onOutside: () => {
            open.value = false;
          },
          afterOpen: readInheritedDirection,
        },
        {
          default: () =>
            h(
              VaDropdownContent,
              {
                role: "dialog",
                dir: popupDirection.value,
                "data-adapttable-part": "filter-header-menu",
                class: [
                  "adapttable-vuestic-ui-header-menu",
                  control.menuClassName,
                ],
                "aria-label": control.label,
                onKeydown: dismiss,
                style: { maxBlockSize: "14rem", overflow: "auto" },
              },
              { default: () => renderChoices(control) }
            ),
        }
      ),
    ]),
};
const Render = () =>
  FilterHeaderControlChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template><Render /></template>
