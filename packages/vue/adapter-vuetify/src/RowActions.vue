<script setup lang="ts" generic="TRow">
import type { Attrs, RowActionControl } from "@adapttable/vue";
import {
  type DataTableClassNames,
  isDangerColor,
  RowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  scheduleTick,
} from "@adapttable/vue/adapter";
import {
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  mergeProps,
  shallowRef,
} from "vue";
import { VBtn } from "vuetify/components/VBtn";
import { VList, VListItem } from "vuetify/components/VList";
import { VMenu } from "vuetify/components/VMenu";

import { VuetifySurface } from "./table/VuetifySurface";

const config = defineProps<{
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly classNames: DataTableClassNames;
}>();
const menuAttrs: HTMLAttributes = { role: "menu" };
function stopPropagation(event: Event): void {
  event.stopPropagation();
}
const wrapper = shallowRef<HTMLElement | null>(null);
/**
 * A chosen action closes the menu. VMenu keeps focus while it is open and
 * leaves it nowhere when it closes, so the menu's button takes it then, unless
 * the action moved it.
 */
function returnFocus(event: MouseEvent): void {
  const entry = event.currentTarget;
  scheduleTick(() => {
    const focused = wrapper.value?.ownerDocument.activeElement;
    if (focused === entry || focused === focused?.ownerDocument.body)
      wrapper.value?.querySelector("button")?.focus({ preventScroll: true });
  });
}
function triggerAttrs(activator: Record<string, unknown>): Attrs {
  const native: ButtonHTMLAttributes = {
    type: "button",
    "aria-label": config.label,
    onClick: stopPropagation,
    onPointerdown: stopPropagation,
  };
  return mergeProps(
    activator,
    { ...native },
    {
      "data-adapttable-part": "row-actions-trigger",
      class: config.classNames.rowActionsTrigger,
    }
  );
}
/** VListItem's `title` is its text, so why an action is blocked goes under it. */
function menuItemText(action: RowActionControl<TRow>): Attrs {
  const { title } = action.attrs;
  const reason = title === action.label ? undefined : title;
  return {
    title: action.label,
    subtitle: reason,
    "aria-description": reason,
  };
}
function actionAttrs(action: RowActionControl<TRow>, menu: boolean): Attrs {
  const native: ButtonHTMLAttributes = {
    type: "button",
    ...(menu
      ? { role: "menuitem", onClick: returnFocus }
      : { onClick: stopPropagation }),
  };
  return mergeProps(
    action.attrs,
    { ...native },
    {
      class: [
        config.classNames.actionButton,
        isDangerColor(action.action.color) ? "text-error" : undefined,
      ],
      ...(menu
        ? {
            ...menuItemText(action),
            tag: "button",
            prependGap: 12,
          }
        : { variant: "text", size: "small" }),
    }
  );
}
</script>

<template>
  <span
    v-if="layout === 'menu' && controls.length"
    ref="wrapper"
    data-adapttable-part="row-actions-menu"
    :class="classNames.rowActionsMenu"
    ><VMenu location="bottom end">
      <template #activator="{ props }">
        <VBtn v-bind="triggerAttrs(props)" icon size="small" variant="text"
          >⋮</VBtn
        >
      </template>
      <VList
        v-bind="menuAttrs"
        data-adapttable-part="row-actions-list"
        :class="classNames.rowActionsList"
      >
        <VuetifySurface
          v-for="action in controls"
          :key="action.key"
          :component="VListItem"
          :attrs="actionAttrs(action, true)"
          ><template v-if="rowActionIconOnly(action)" #prepend
            ><span aria-hidden="true"
              ><RowActionContent :control="action" /></span></template
        ></VuetifySurface>
      </VList> </VMenu
  ></span>
  <template v-else>
    <VuetifySurface
      v-for="action in controls"
      :key="action.key"
      :component="VBtn"
      :attrs="actionAttrs(action, false)"
      ><RowActionContent :control="action"
    /></VuetifySurface>
  </template>
</template>
