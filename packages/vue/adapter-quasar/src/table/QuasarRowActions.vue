<script setup lang="ts" generic="TRow">
import type { RowActionControl } from "@adapttable/vue";
import {
  type DataTableClassNames,
  focusWasTaken,
  mergeVueAttrs,
  RowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
} from "@adapttable/vue/adapter";
import { QMenu } from "quasar";
import { computed, ref, watch } from "vue";

import { focusMenuItem, moveMenuFocus } from "../actions/menuFocus";
import QuasarButton from "../controls/QuasarButton.vue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  controls: readonly RowActionControl<TRow>[];
  layout?: RowActionsLayout;
  label: string;
  classNames: DataTableClassNames;
}>();
const open = ref(false);
const menu = ref<InstanceType<typeof QMenu> | null>(null);
const triggerView = ref<Window | null>(null);
let trigger: HTMLElement | null = null;
let opener: HTMLElement | null = null;
/** Quasar parks a pressed button's focus on a part inside it. */
function opening() {
  const active = document.activeElement;
  opener =
    active instanceof HTMLElement && trigger?.contains(active)
      ? active
      : trigger;
}
/** The button takes the focus at once, so what an action opens can hold it. */
function returnFocus() {
  if (!focusWasTaken(trigger, menu.value?.contentEl))
    opener?.focus({ preventScroll: true });
}
const updatePosition = () => menu.value?.updatePosition();
function shown() {
  updatePosition();
  const list = menu.value?.contentEl;
  if (list instanceof HTMLElement) focusMenuItem(list);
}
function clicked(event: MouseEvent) {
  event.stopPropagation();
  // QMenu portals its contents; its component $el is not the trigger's DOM.
  trigger = event.currentTarget as HTMLElement | null;
  triggerView.value = trigger?.ownerDocument.defaultView ?? null;
}
watch(
  open,
  (expanded, _previous, cleanup) => {
    if (!expanded) return;
    const view = triggerView.value;
    if (!view) return;
    view.addEventListener("scroll", updatePosition, true);
    view.addEventListener("resize", updatePosition);
    cleanup(() => {
      view.removeEventListener("scroll", updatePosition, true);
      view.removeEventListener("resize", updatePosition);
    });
  },
  { flush: "post" }
);
/** Quasar puts these on the list it draws; its types name its props alone. */
const menuAttrs = computed(() => ({
  role: "menu",
  "aria-label": props.label,
  onKeydown: moveMenuFocus,
}));
function actionAttrs(action: RowActionControl<TRow>) {
  return mergeVueAttrs(action.attrs, {
    ...(props.layout === "menu" ? { role: "menuitem" } : {}),
    class: props.classNames.actionButton,
    onClick: (event: MouseEvent) => {
      event.stopPropagation();
      if (!action.attrs.disabled) open.value = false;
    },
  });
}
</script>

<template>
  <QuasarButton
    v-if="layout === 'menu' && controls.length"
    :attrs="{
      'data-adapttable-part': 'row-actions-trigger',
      'aria-label': label,
      'aria-haspopup': 'menu',
      'aria-expanded': open,
      class: classNames.rowActionsTrigger,
      onClick: clicked,
    }"
  >
    <span aria-hidden="true">⋮</span>
    <QMenu
      ref="menu"
      v-model="open"
      no-refocus
      v-bind="menuAttrs"
      :class="[classNames.rowActionsMenu, classNames.rowActionsList]"
      data-adapttable-part="row-actions-menu"
      @before-show="opening"
      @show="shown"
      @before-hide="returnFocus"
    >
      <div class="adapttable-quasar-row-actions-menu">
        <QuasarButton
          v-for="action in controls"
          :key="action.key"
          :attrs="actionAttrs(action)"
          :label="rowActionIconOnly(action) ? undefined : action.label"
          ><template v-if="rowActionIconOnly(action)"
            ><span class="q-mr-sm" aria-hidden="true"
              ><RowActionContent :control="action" /></span
            >{{ action.label }}</template
          ></QuasarButton
        >
      </div>
    </QMenu>
  </QuasarButton>
  <template v-else>
    <QuasarButton
      v-for="action in controls"
      :key="action.key"
      :attrs="actionAttrs(action)"
      :label="rowActionIconOnly(action) ? undefined : action.label"
      ><RowActionContent v-if="rowActionIconOnly(action)" :control="action"
    /></QuasarButton>
  </template>
</template>
