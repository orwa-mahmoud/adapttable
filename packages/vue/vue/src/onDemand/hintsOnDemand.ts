import {
  type Component,
  defineComponent,
  Fragment,
  getCurrentInstance,
  h,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  onUpdated,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";

import { isHydrating } from "../store";
import { type OnDemand, onDemand } from "./onDemand";

/** A control's hint. */
export interface ControlHint {
  /** What it says; without it the control is drawn alone. */
  readonly text: string | undefined;
  /** The control's own name; a hint that says more is its description. */
  readonly name?: string;
  /** A disabled control takes no pointer, so it keeps the native `title`. */
  readonly disabled?: boolean;
  /** The control's key among its siblings. */
  readonly key?: PropertyKey;
}

/** What a kit's tooltip gets, drawn beside the control it belongs to. */
export interface ControlHintTipProps {
  readonly text: string;
  /** The control. The tooltip stands by it and never wraps it. */
  readonly anchor: HTMLElement;
  readonly open: boolean;
  /** The tooltip closes itself: a press elsewhere, or Escape. */
  readonly onClose: () => void;
}

interface HintedControlProps {
  readonly tip: OnDemand<Component>;
  readonly delay: number;
  readonly hint: ControlHint;
  readonly text: string;
  readonly draw: (attrs: Record<string, unknown>) => VNodeChild;
}

/**
 * A control and, once it is loaded, its tooltip beside it. The control is the
 * first child from the start, so it is the same element before and after.
 */
const HintedControl = /* @__PURE__ */ defineComponent(
  (props: HintedControlProps) => {
    const instance = getCurrentInstance();
    // The server drew the native hint, so the browser takes that over.
    const served = shallowRef(isHydrating());
    const anchor = shallowRef<HTMLElement | null>(null);
    const open = shallowRef(false);
    /** Whether the tooltip is on the page: it opens once it is. */
    const placed = shallowRef(false);
    let timer: ReturnType<typeof setTimeout> | undefined;

    function hide(): void {
      clearTimeout(timer);
      open.value = false;
    }
    function show(delay: number): void {
      props.tip.request();
      clearTimeout(timer);
      timer = setTimeout(() => {
        open.value = true;
      }, delay);
    }
    const listeners: Readonly<Record<string, (event: Event) => void>> = {
      pointerenter: (event) => {
        // A finger has no hover: its press is the control's.
        if (!("pointerType" in event) || event.pointerType !== "touch")
          show(props.delay);
      },
      pointerleave: hide,
      pointerdown: hide,
      focusin: ({ target }) => {
        if (target instanceof Element && target.matches(":focus-visible"))
          show(0);
        else props.tip.request();
      },
      focusout: hide,
    };
    function release(element: HTMLElement | null): void {
      for (const [name, listener] of Object.entries(listeners))
        element?.removeEventListener(name, listener);
    }
    function follow(): void {
      // Text nodes that mark a fragment stand before the control's element.
      const start: unknown = instance?.proxy?.$el;
      let node = start instanceof Node ? start.nextSibling : null;
      while (node && !(node instanceof HTMLElement)) node = node.nextSibling;
      const element = node;
      if (element === anchor.value) return;
      release(anchor.value);
      anchor.value = element;
      for (const [name, listener] of Object.entries(listeners))
        element?.addEventListener(name, listener);
    }
    onMounted(() => {
      served.value = false;
      follow();
    });
    onUpdated(follow);
    onDeactivated(hide);
    onBeforeUnmount(() => {
      hide();
      release(anchor.value);
    });
    // A button that is disabled under the reader loses the pointer and the focus
    // without a word, so its hint would open again once it is enabled.
    watch(() => props.hint.disabled, hide);
    // Escape takes an open hint away, and still reaches what is around it.
    watch(open, (shown, _previous, onCleanup) => {
      if (!shown) return;
      const key = (event: KeyboardEvent): void => {
        if (event.key === "Escape") hide();
      };
      document.addEventListener("keydown", key, true);
      onCleanup(() => {
        document.removeEventListener("keydown", key, true);
      });
    });
    return () => {
      const { hint, text, draw } = props;
      const Tip =
        hint.disabled || served.value ? undefined : props.tip.loaded.value;
      const control = draw(
        Tip
          ? { "aria-description": text === hint.name ? undefined : text }
          : { title: text }
      );
      const tip =
        Tip && anchor.value && (open.value || placed.value)
          ? h(Tip, {
              text,
              anchor: anchor.value,
              open: open.value && placed.value,
              onClose: hide,
              onVnodeMounted: () => {
                placed.value = true;
              },
              onVnodeUnmounted: () => {
                placed.value = false;
              },
            })
          : null;
      return h(Fragment, null, [control, tip]);
    };
  },
  {
    name: "HintedControl",
    inheritAttrs: false,
    props: ["tip", "delay", "hint", "text", "draw"],
  }
);

/**
 * A kit's hint for its icon buttons, whose tooltip is loaded when the first
 * hinted control gets the pointer or the focus. Until then, and if it does not
 * load, the control has the native `title`. The control keeps its element when
 * the tooltip arrives, and a closing tooltip moves no focus.
 *
 * @param load - Imports the kit's tooltip, which takes
 *   {@link ControlHintTipProps}.
 * @param delay - How long the pointer rests on a control before its hint opens,
 *   in milliseconds.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function hintsOnDemand(
  load: () => Promise<Component>,
  delay = 0
): (
  hint: ControlHint,
  draw: (attrs: Record<string, unknown>) => VNodeChild
) => VNodeChild {
  const tip = onDemand(load);
  return (hint, draw) =>
    hint.text
      ? h(HintedControl, {
          key: hint.key,
          tip,
          delay,
          hint,
          text: hint.text,
          draw,
        })
      : draw({ key: hint.key });
}
