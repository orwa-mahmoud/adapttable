<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  useFilterHeaderControl,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  MenuCheckboxItem,
  MenuItemIndicator,
  MenuItemText,
  MenuRoot,
  MenuTrigger,
} from "@ark-ui/vue";
import { h, shallowRef, watch } from "vue";

import { arkInput } from "../controls/basic";
import { arkDirection } from "../controls/direction";
import {
  arkMenuContent,
  MENU_POSITIONING,
  MENU_PRESENCE,
} from "../controls/menu";
import { arkSelect } from "../controls/select";

const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const active = useScopeActivity();
// The menu opens only in an active scope: closed on the server and while a
// cached table is away, with the same trigger element throughout.
const menuOpen = shallowRef(false);
watch(active, (isActive) => {
  if (!isActive) menuOpen.value = false;
});
const controls: FilterHeaderSlots = {
  Search: (control) =>
    arkInput({
      ...control,
      type: "search",
      attrs: {
        "data-adapttable-part": "filter-header-input",
        dir: props.dir,
        "aria-label": control.label,
        placeholder: control.placeholder,
        class: control.className,
      },
    }),
  Select: (control) =>
    arkSelect({
      ...control,
      attrs: {
        "data-adapttable-part": "filter-header-input",
        dir: props.dir,
        "aria-label": control.label,
        class: control.className,
      },
    }),
  Range: (control) =>
    arkInput({
      ...control,
      attrs: { "aria-label": control.label, dir: props.dir },
    }),
  Multi: (control) => {
    const item = (option: (typeof control.options)[number]) =>
      h(
        MenuCheckboxItem,
        {
          key: option.value,
          value: option.value,
          checked: control.selected.includes(option.value),
          closeOnSelect: closeOnSelect === true,
          "onUpdate:checked": (checked: boolean) =>
            control.onToggle(option.value, checked),
          class: "adapttable-ark-ui-menu-item",
        },
        {
          default: () => [
            h(MenuItemText, null, { default: () => option.label }),
            h(MenuItemIndicator, {
              class: "adapttable-ark-ui-item-check",
              "aria-hidden": true,
            }),
          ],
        }
      );
    const trigger = () =>
      h(
        MenuTrigger,
        {
          "data-adapttable-part": "filter-header-input",
          "aria-label": `${control.label}: ${control.summary}`,
          dir: props.dir,
          class: ["adapttable-ark-ui-select", control.className],
        },
        { default: () => control.summary }
      );
    const menu = () =>
      h(
        MenuRoot,
        {
          ...MENU_PRESENCE,
          key: `${props.def.key}:${props.def.type}`,
          open: active.value && menuOpen.value,
          onOpenChange: (details: { open: boolean }) => {
            menuOpen.value = active.value && details.open;
          },
          positioning: { ...MENU_POSITIONING, placement: "bottom-start" },
        },
        {
          default: () => [
            trigger(),
            arkMenuContent(
              {
                "data-adapttable-part": "filter-header-menu",
                "aria-label": control.label,
                class: control.menuClassName,
              },
              () => control.options.map(item)
            ),
          ],
        }
      );
    return arkDirection(props.dir, menu);
  },
};
const Render = () =>
  FilterHeaderControlChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render :dir="props.dir" />
</template>
