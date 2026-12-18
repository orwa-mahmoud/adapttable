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

import { bvnButton } from "../controls/button";
import BvnCheckbox from "../controls/BvnCheckbox.vue";
import BvnInput from "../controls/BvnInput.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import {
  BvnAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";
import { useOutsideDismiss } from "../overlays/outsideDismiss";

defineOptions({ name: "BvnFilterHeaderControl" });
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
// A cached table that leaves the page takes its open popup with it.
watch(
  active,
  (live) => {
    if (!live) open.value = false;
  },
  { flush: "sync" }
);
const trigger = shallowRef<HTMLElement | null>(null);
const menu = shallowRef<HTMLElement | null>(null);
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
  open.value = false;
  if (active.value && trigger.value?.isConnected) trigger.value.focus();
};
// The popover binds no trigger of its own, so a press elsewhere closes it.
useOutsideDismiss(
  () => active.value && open.value,
  () => trigger.value?.ownerDocument,
  () => [menu.value, trigger.value],
  () => {
    open.value = false;
  }
);
const setMenu = (element: unknown) => {
  menu.value = element instanceof HTMLElement ? element : null;
  if (!menu.value) return;
  presentPopoverContent(menu.value);
  readInheritedDirection();
};
const renderChoices = (control: Parameters<FilterHeaderSlots["Multi"]>[0]) =>
  control.options.map((option) =>
    h(BvnCheckbox, {
      key: option.value,
      label: option.label,
      labelVisible: true,
      checked: control.selected.includes(option.value),
      onChange: (checked) => control.onToggle(option.value, checked),
    })
  );
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(BvnInput, {
      type: "search",
      dir: props.dir,
      value: control.value,
      "data-adapttable-part": "filter-header-input",
      "aria-label": control.label,
      placeholder: control.placeholder,
      class: control.className,
      onChange: control.onChange,
    }),
  Select: (control) =>
    h(BvnSelect, {
      value: control.value,
      dir: props.dir,
      options: control.options,
      "data-adapttable-part": "filter-header-input",
      "aria-label": control.label,
      class: control.className,
      onChange: control.onChange,
    }),
  Range: (control) =>
    h(BvnInput, {
      value: control.value,
      type: control.type,
      dir: props.dir,
      "aria-label": control.label,
      onChange: control.onChange,
    }),
  Multi: (control) =>
    h(Fragment, { key: `${props.def.key}:${props.def.type}` }, [
      bvnButton(
        {
          ref: setTrigger,
          dir: props.dir,
          "data-adapttable-part": "filter-header-input",
          class: control.className,
          "aria-label": control.label,
          "aria-haspopup": "dialog",
          "aria-expanded": open.value,
          onClick: () => {
            open.value = !open.value;
          },
          onKeydown: dismiss,
        },
        control.summary
      ),
      h(
        BvnAnchoredPopover,
        {
          open: active.value && open.value,
          anchor: trigger.value,
          container: fullscreen.value?.container ?? undefined,
          placement:
            popupDirection.value === "rtl" ? "bottom-end" : "bottom-start",
          overlayStyle: { direction: popupDirection.value },
          afterOpen: readInheritedDirection,
        },
        {
          default: () =>
            h(
              "div",
              {
                role: "dialog",
                ref: setMenu,
                dir: popupDirection.value,
                "data-adapttable-part": "filter-header-menu",
                class: ["vstack gap-1 p-2", control.menuClassName],
                "aria-label": control.label,
                onKeydown: dismiss,
                style: { maxBlockSize: "14rem", overflow: "auto" },
              },
              renderChoices(control)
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
