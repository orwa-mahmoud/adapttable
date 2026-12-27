import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onUpdated,
  type PropType,
  shallowRef,
  watchEffect,
} from "vue";
import { VaDropdown } from "vuestic-ui";

import { guardDropdownContent, noteUnhandledEscape } from "./escape";
import { LAYER_CLASS } from "./layer";

/** Where a popup opens against its anchor; `start` and `end` follow the popup's own direction. */
export type PopupPlacement =
  "bottom-start" | "bottom-end" | "top-start" | "right-start" | "left-start";

/** An empty box at a viewport point, for the dropdown to open against. */
function pointAnchor(x: number, y: number) {
  return {
    getBoundingClientRect: () => ({
      x,
      y,
      left: x,
      right: x,
      top: y,
      bottom: y,
      width: 0,
      height: 0,
    }),
    contextElement: undefined,
  };
}

/**
 * A Vuestic UI dropdown that opens against an element the table already owns,
 * such as a toolbar button or a menu trigger, instead of wrapping its own
 * anchor. The dropdown keeps its positioning, flipping, teleport and z-index
 * stacking; the table keeps the open state, the trigger's ARIA, Escape and
 * focus, so the dropdown never toggles or refocuses on its own.
 *
 * The content's root element is the floating element itself, so a `dir` on it
 * decides which edge `start` and `end` align to.
 */
export const VuesticAnchoredPopover = defineComponent(
  (
    props: {
      readonly open: boolean;
      readonly anchor: HTMLElement | null | undefined;
      /** A viewport point to open at instead of an element, as a context menu does. */
      readonly point?: { readonly x: number; readonly y: number };
      readonly container?: HTMLElement | string;
      readonly placement: PopupPlacement;
      readonly offset?: number;
      readonly contentClass?: string;
      /** A press outside the anchor and the popup; Vuestic UI counts its own teleported children as inside. */
      readonly onOutside?: () => void;
      readonly afterOpen?: () => void;
    },
    { slots }
  ) => {
    const dropdown = shallowRef<{ readonly floating?: unknown }>();
    // Vuestic UI opens at a pointer through `cursor`: an anchor that is only a
    // box, here an empty one at the point.
    const x = computed(() => props.point?.x);
    const y = computed(() => props.point?.y);
    const cursor = computed(() =>
      x.value === undefined || y.value === undefined
        ? false
        : pointAnchor(x.value, y.value)
    );
    // The table's content and its owned anchor record the Escapes no control
    // handled before the dropdown's own listeners cancel them.
    let content: Element | null = null;
    let releaseContent: (() => void) | undefined;
    let anchor: Element | null = null;
    const bind = () => {
      const floating = dropdown.value?.floating;
      const nextContent = floating instanceof Element ? floating : null;
      const nextAnchor = props.point ? null : (props.anchor ?? null);
      if (nextContent !== content) {
        releaseContent?.();
        releaseContent = nextContent
          ? guardDropdownContent(nextContent)
          : undefined;
        content = nextContent;
      }
      if (nextAnchor !== anchor) {
        anchor?.removeEventListener("keydown", noteUnhandledEscape, true);
        nextAnchor?.addEventListener("keydown", noteUnhandledEscape, true);
        anchor = nextAnchor;
      }
    };
    watchEffect(bind, { flush: "post" });
    onUpdated(bind);
    onBeforeUnmount(() => {
      releaseContent?.();
      anchor?.removeEventListener("keydown", noteUnhandledEscape, true);
      content = null;
      anchor = null;
    });
    return () =>
      h(
        VaDropdown,
        {
          ref: dropdown,
          modelValue:
            props.open && (props.anchor != null || props.point !== undefined),
          stateful: false,
          anchor: props.point ? undefined : (props.anchor ?? undefined),
          cursor: cursor.value,
          trigger: [],
          placement: props.placement,
          offset: props.offset ?? 4,
          // A popup wider than the room beside its anchor slides back into
          // the viewport, as on a phone.
          stickToEdges: true,
          teleport: props.container,
          keyboardNavigation: false,
          closeOnAnchorClick: false,
          closeOnContentClick: false,
          closeOnFocusOutside: false,
          closeOnClickOutside: props.onOutside !== undefined,
          role: "none",
          ariaLabel: "",
          contentClass: [LAYER_CLASS, props.contentClass]
            .filter(Boolean)
            .join(" "),
          onClickOutside: () => props.onOutside?.(),
          onOpen: () => props.afterOpen?.(),
        },
        {
          // The dropdown needs an anchor node of its own: a hidden stand-in for
          // the owned element given as `anchor`.
          anchor: () => h("span", { hidden: true, "aria-hidden": "true" }),
          default: () => slots.default?.(),
        }
      );
  },
  {
    name: "VuesticAnchoredPopover",
    props: {
      open: { type: Boolean, default: false },
      anchor: { type: Object as PropType<HTMLElement | null | undefined> },
      point: {
        type: Object as PropType<{ readonly x: number; readonly y: number }>,
      },
      container: { type: [Object, String] as PropType<HTMLElement | string> },
      placement: { type: String as PropType<PopupPlacement>, required: true },
      offset: { type: Number },
      contentClass: { type: String },
      onOutside: { type: Function as PropType<() => void> },
      afterOpen: { type: Function as PropType<() => void> },
    },
  }
);
