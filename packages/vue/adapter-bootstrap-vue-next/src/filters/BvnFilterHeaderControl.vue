<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  FULLSCREEN_MODEL,
  useFeatureState,
  useFilterHeaderControl,
  useHeaderFilterPopup,
  useOutsideDismiss,
} from "@adapttable/vue/adapter";
import { Fragment, h, shallowRef, watch } from "vue";

import { bvnButton } from "../controls/button";
import BvnCheckbox from "../controls/BvnCheckbox.vue";
import BvnInput from "../controls/BvnInput.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import {
  BvnAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";

defineOptions({ name: "BvnFilterHeaderControl" });
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const fullscreen = useFeatureState(FULLSCREEN_MODEL);
const { active, open, trigger, setTrigger, direction, readDirection, dismiss } =
  useHeaderFilterPopup<TRow>(props);
// A cached table that leaves the page takes its open popup with it.
watch(
  active,
  (live) => {
    if (!live) open.value = false;
  },
  { flush: "sync" }
);
const menu = shallowRef<HTMLElement | null>(null);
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
  readDirection();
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
          placement: direction.value === "rtl" ? "bottom-end" : "bottom-start",
          overlayStyle: { direction: direction.value },
          afterOpen: readDirection,
        },
        {
          default: () =>
            h(
              "div",
              {
                role: "dialog",
                ref: setMenu,
                dir: direction.value,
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
