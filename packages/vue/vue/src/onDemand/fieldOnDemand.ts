import {
  type Component,
  defineComponent,
  getCurrentInstance,
  h,
  onMounted,
  type ShallowRef,
  shallowRef,
  type VNode,
  watch,
} from "vue";

import { scheduleTick } from "../scheduleTick";
import { isHydrating } from "../store";
import { onDemand } from "./onDemand";

/** What a field drawn by {@link fieldOnDemand} is made of. */
export interface FieldOnDemandOptions<TProps> {
  /** The component's name in Vue's devtools. */
  readonly name: string;
  /** The props both fields take; other attributes reach them too. */
  readonly props: (keyof TProps)[];
  /** Imports the kit's field, as `() => import("./DateInput")` does. */
  readonly load: () => Promise<Component>;
  /** Draws the field until then, on the kit's input. */
  readonly native: (
    props: TProps,
    attrs: Readonly<Record<string, unknown>>
  ) => VNode;
}

/** What a reader does in a field, which a swap would cut short. */
const USES = ["pointerdown", "keydown", "input"] as const;

/** Keeps a focused field's blur from every listener while the field goes. */
function silenceBlur(field: HTMLElement): () => void {
  const view = field.ownerDocument.defaultView;
  const stop = (event: Event): void => {
    if (event.composedPath()[0] === field) event.stopImmediatePropagation();
  };
  for (const name of ["blur", "focusout"])
    view?.addEventListener(name, stop, true);
  return () => {
    for (const name of ["blur", "focusout"])
      view?.removeEventListener(name, stop, true);
  };
}

/**
 * Follows whether the reader is using a field, and calls `left` once they have
 * left it.
 */
function watchUse(field: HTMLElement, left: () => void): () => boolean {
  let inUse = false;
  const use = (): void => {
    inUse = true;
  };
  // A window that loses focus blurs the field and gives it back.
  const settle = (): void => {
    if (field.matches(":focus")) return;
    inUse = false;
    left();
  };
  for (const name of USES) field.addEventListener(name, use);
  field.addEventListener("blur", () => {
    scheduleTick(settle);
  });
  return () => inUse;
}

/**
 * A field whose library control is loaded when the first one is drawn. Until
 * then, and if it does not load, the field is the native one, usable at once.
 * The value is the caller's, so it is the same in both. A focused field hands
 * its focus on without a blur, and an editor around it stays open. A field the
 * reader is typing in, or whose browser popup is open, waits until they leave.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function fieldOnDemand<TProps extends Record<string, unknown>>(
  field: FieldOnDemandOptions<TProps>
) {
  const control = onDemand(field.load);
  return defineComponent<TProps>(
    (props, { attrs, expose }) => {
      const instance = getCurrentInstance();
      // The server drew the native field, so the browser takes that over.
      const drawn: ShallowRef<Component | undefined> = shallowRef(
        isHydrating() ? undefined : control.loaded.value
      );
      let inUse = (): boolean => false;
      function input(): HTMLInputElement | null {
        const root: unknown = instance?.proxy?.$el;
        if (!(root instanceof Element)) return null;
        return root instanceof HTMLInputElement
          ? root
          : root.querySelector("input");
      }
      function swap(): void {
        if (drawn.value || !control.loaded.value) return;
        const native = input();
        const focused = native?.matches(":focus") === true;
        // A day half typed is in the native field alone.
        if (native && focused && (inUse() || native.validity.badInput)) return;
        const release = native && focused ? silenceBlur(native) : undefined;
        drawn.value = control.loaded.value;
        scheduleTick(() => {
          release?.();
          if (focused) input()?.focus({ preventScroll: true });
        });
      }
      onMounted(() => {
        const native = input();
        if (!drawn.value && native) inUse = watchUse(native, swap);
        control.request();
        swap();
      });
      watch(control.loaded, swap, { flush: "post" });
      expose({
        get input() {
          return input();
        },
        focus: () => input()?.focus(),
      });
      return () => {
        if (!drawn.value) return field.native(props, attrs);
        const all: Record<string, unknown> = { ...attrs, ...props };
        return h(drawn.value, all);
      };
    },
    { name: field.name, inheritAttrs: false, props: field.props }
  );
}
