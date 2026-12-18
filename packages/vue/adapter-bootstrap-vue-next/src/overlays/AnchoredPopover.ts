import { BPopover } from "bootstrap-vue-next";
import {
  type CSSProperties,
  defineComponent,
  h,
  type PropType,
  shallowRef,
  type VNodeChild,
  watchEffect,
} from "vue";

const containerKeys = new WeakMap<Element, number>();
let nextContainerKey = 0;
/** A stable key per container, so a moved container remounts the popup there. */
function containerKey(container: Element | undefined): number {
  if (!container) return 0;
  let key = containerKeys.get(container);
  if (key === undefined) {
    key = ++nextContainerKey;
    containerKeys.set(container, key);
  }
  return key;
}

/**
 * A BootstrapVue Next popover that opens against an element the table already
 * owns, such as a toolbar button. The table decides when it is open, so the
 * popover is `manual`: it keeps its placement, flip and shift, and motion,
 * and binds no trigger of its own. Its body mounts only while it is open.
 *
 * The popover is drawn from the first time it opens: before that there is
 * nothing to place, and a server render or the hydrating client draws the
 * same empty output, with no browser-only measurement.
 */
export const BvnAnchoredPopover = defineComponent(
  (
    props: {
      readonly open: boolean;
      readonly anchor: HTMLElement | null | undefined;
      readonly container?: HTMLElement;
      readonly placement: "bottom-start" | "bottom-end";
      readonly overlayClass?: string;
      readonly overlayStyle?: CSSProperties;
      readonly afterOpen?: () => void;
    },
    { slots }
  ) => {
    const opened = shallowRef(false);
    watchEffect(() => {
      if (props.open && props.anchor != null) opened.value = true;
    });
    return () =>
      opened.value
        ? h(
            BPopover,
            {
              // A container that moves (fullscreen) needs a fresh popup inside
              // the new container.
              key: containerKey(props.container),
              modelValue: props.open && props.anchor != null,
              manual: true,
              target: props.anchor ?? null,
              reference: props.anchor ?? null,
              placement: props.placement,
              delay: 0,
              offset: 4,
              lazy: true,
              unmountLazy: true,
              // The popover stays where it opened when its anchor scrolls out of
              // view; the table closes it.
              noHide: true,
              strategy: "fixed",
              boundary: "viewport",
              teleportTo:
                props.container ?? props.anchor?.ownerDocument.body ?? "body",
              bodyClass: "p-0",
              class: [
                "adapttable-bootstrap-vue-next-popover",
                props.overlayClass,
              ],
              style: props.overlayStyle,
              onShown: () => props.afterOpen?.(),
            },
            { default: () => slots.default?.() as VNodeChild }
          )
        : null;
  },
  {
    name: "BvnAnchoredPopover",
    props: {
      open: { type: Boolean, default: false },
      anchor: { type: Object as PropType<HTMLElement | null | undefined> },
      container: { type: Object as PropType<HTMLElement | undefined> },
      placement: {
        type: String as PropType<"bottom-start" | "bottom-end">,
        required: true,
      },
      overlayClass: { type: String },
      overlayStyle: { type: Object as PropType<CSSProperties> },
      afterOpen: { type: Function as PropType<() => void> },
    },
  }
);

/**
 * BootstrapVue Next marks every popover `role="tooltip"`. A panel that
 * carries its own dialog role must not sit inside a tooltip, so the wrapper
 * becomes presentational once the panel is open.
 */
export function presentPopoverContent(panel: Element): void {
  panel.closest('[role="tooltip"]')?.setAttribute("role", "presentation");
}
