<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  FULLSCREEN_MODEL,
  useFeatureState,
  useFilterHeaderControl,
  useHeaderFilterPopup,
} from "@adapttable/vue/adapter";
import { Popover, Space } from "ant-design-vue";
import { h } from "vue";

import AntdCheckbox from "../controls/AntdCheckbox.vue";
import AntdInput from "../controls/AntdInput.vue";
import AntdSelect from "../controls/AntdSelect.vue";
import { antdButton } from "../controls/button";
import { popupContainer } from "../controls/popupContainer";
import { antdValueField } from "../controls/valueField";
import { presentPopoverContent } from "../overlays/AnchoredPopover";

defineOptions({ name: "AntdFilterHeaderControl" });
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const fullscreen = useFeatureState(FULLSCREEN_MODEL);
const { open, setTrigger, direction, readDirection, dismiss } =
  useHeaderFilterPopup<TRow>(props);
const renderChoices = (control: Parameters<FilterHeaderSlots["Multi"]>[0]) =>
  control.options.map((option) =>
    h(AntdCheckbox, {
      key: option.value,
      label: option.label,
      labelVisible: true,
      checked: control.selected.includes(option.value),
      onChange: (checked) => control.onToggle(option.value, checked),
    })
  );
// A list or a calendar under a header cell mounts outside the scroll box, as the
// checklist does, so a short table does not clip it.
const layer = () => ({
  teleported: true,
  appendTo: fullscreen.value?.container ?? undefined,
});
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(AntdInput, {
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
    h(AntdSelect, {
      value: control.value,
      dir: props.dir,
      options: control.options,
      "data-adapttable-part": "filter-header-input",
      "aria-label": control.label,
      class: control.className,
      onChange: control.onChange,
      ...layer(),
    }),
  Range: (control) =>
    antdValueField(
      {
        value: control.value,
        type: control.type,
        dir: props.dir,
        "aria-label": control.label,
        onChange: control.onChange,
      },
      layer()
    ),
  Multi: (control) =>
    h(
      Popover,
      {
        key: `${props.def.key}:${props.def.type}`,
        open: open.value,
        trigger: ["click"],
        arrow: false,
        destroyTooltipOnHide: true,
        getPopupContainer: popupContainer(
          true,
          fullscreen.value?.container ?? undefined
        ),
        placement: direction.value === "rtl" ? "bottomRight" : "bottomLeft",
        overlayStyle: { direction: direction.value },
        onOpenChange: (value: boolean) => {
          open.value = value;
        },
        afterVisibleChange: (visible: boolean) => {
          if (visible) readDirection();
        },
      },
      {
        default: () =>
          antdButton(
            {
              ref: setTrigger,
              dir: props.dir,
              "data-adapttable-part": "filter-header-input",
              class: control.className,
              "aria-label": control.label,
              "aria-haspopup": "dialog",
              "aria-expanded": open.value,
              onKeydown: dismiss,
            },
            control.summary
          ),
        content: () =>
          h(
            Space,
            {
              direction: "vertical",
              align: "start",
              role: "dialog",
              ref: (instance: unknown) => {
                const host =
                  instance && typeof instance === "object" && "$el" in instance
                    ? instance.$el
                    : null;
                if (!(host instanceof Element)) return;
                presentPopoverContent(host);
                readDirection();
              },
              dir: direction.value,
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
