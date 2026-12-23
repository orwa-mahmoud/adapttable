<script setup lang="ts" generic="TRow">
import type { Direction, RowActionControl } from "@adapttable/vue";
import {
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  scheduleTick,
} from "@adapttable/vue/adapter";
import { NPopover } from "naive-ui";
import {
  computed,
  Fragment,
  h,
  type HTMLAttributes,
  mergeProps,
  shallowRef,
} from "vue";

import { naiveButton } from "./controls/button";
import { useNaiveOverlayContainer } from "./controls/overlayContainer";

defineOptions({ name: "NaiveRowActions" });
const props = defineProps<{
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly dir?: Direction;
  readonly classNames?: {
    readonly actionButton?: string;
    readonly rowActionsList?: string;
    readonly rowActionsMenu?: string;
    readonly rowActionsTrigger?: string;
  };
}>();
const open = shallowRef(false);
const trigger = shallowRef<HTMLElement | null>(null);
const container = useNaiveOverlayContainer();
const enabledActions = (surface: Element): HTMLElement[] => [
  ...surface.querySelectorAll<HTMLElement>("button:not(:disabled)"),
];
let menu: unknown = null;
/** The menu mounts beside the table's other overlays, so focus goes to it. */
function focusMenu(element: unknown): void {
  if (element === menu) return;
  menu = element;
  if (!(element instanceof HTMLElement)) return;
  scheduleTick(() =>
    enabledActions(element)[0]?.focus({ preventScroll: true })
  );
}
/** Tab past either end of the menu leaves it, as Escape does. */
function leavesMenu(event: KeyboardEvent): boolean {
  if (event.key !== "Tab" || !(event.currentTarget instanceof HTMLElement))
    return false;
  const actions = enabledActions(event.currentTarget);
  return event.target === (event.shiftKey ? actions[0] : actions.at(-1));
}
function dismiss(event: KeyboardEvent): void {
  if (!open.value || (event.key !== "Escape" && !leavesMenu(event))) return;
  event.preventDefault();
  event.stopPropagation();
  open.value = false;
  scheduleTick(() => trigger.value?.focus());
}
// Naive forwards these public Vue fallthrough attrs to its popover body.
const surfaceAttrs = computed<HTMLAttributes>(() => ({
  role: "dialog",
  "aria-label": props.label,
  dir: props.dir,
  "data-adapttable-part": "row-actions-list",
  class: props.classNames?.rowActionsList,
  style: { padding: "4px" },
  onKeydown: dismiss,
  onPointerdown: (event: PointerEvent) => event.stopPropagation(),
}));
/**
 * A chosen action closes the menu, and focus goes back to its button before
 * the action runs, so a surface the action opens returns focus there.
 */
function closeToTrigger(event: MouseEvent): void {
  event.stopPropagation();
  if (!open.value) return;
  open.value = false;
  trigger.value?.focus({ preventScroll: true });
}
const Actions = ({ menu = false }: { readonly menu?: boolean }) =>
  h(
    Fragment,
    null,
    props.controls.map((control) =>
      naiveButton(
        mergeProps({ onClick: closeToTrigger }, control.attrs, {
          key: control.key,
          class: props.classNames?.actionButton,
          style: menu
            ? { width: "100%", justifyContent: "flex-start" }
            : undefined,
        }),
        menu ? control.label : rowActionContent(control),
        { quaternary: menu },
        menu && rowActionIconOnly(control)
          ? () => rowActionContent(control)
          : undefined
      )
    )
  );
const Trigger = () =>
  naiveButton(
    {
      ref: (element: HTMLElement | null) => {
        trigger.value = element;
      },
      "data-adapttable-part": "row-actions-trigger",
      "aria-label": props.label,
      "aria-haspopup": "dialog",
      "aria-expanded": open.value,
      class: props.classNames?.rowActionsTrigger,
      onClick: (event: MouseEvent) => event.stopPropagation(),
      onKeydown: dismiss,
    },
    "⋮"
  );
</script>

<template>
  <span
    v-if="layout === 'menu' && controls.length"
    data-adapttable-part="row-actions-menu"
    :class="classNames?.rowActionsMenu"
    ><NPopover
      v-bind="surfaceAttrs"
      :show="open"
      trigger="click"
      :to="container()"
      :placement="dir === 'rtl' ? 'bottom-start' : 'bottom-end'"
      :show-arrow="false"
      @update:show="open = $event"
    >
      <template #trigger><Trigger /></template>
      <div :ref="focusMenu" style="display: flex; flex-direction: column">
        <Actions :menu="true" />
      </div> </NPopover
  ></span>
  <Actions v-else />
</template>
