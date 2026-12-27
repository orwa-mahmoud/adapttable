import { type ComponentPublicInstance, type ShallowRef, shallowRef } from "vue";

import type { Attrs } from "../attrs";
import { isElementRef } from "../layout/overlayFocus";
import { useElementRef } from "../useElementRef";

/**
 * Gives the element a library component draws to the ref its attributes carry.
 *
 * @param attrs - The attributes the control was given, with their `ref`.
 * @param isRoot - Whether an element is the one the kit expects; any HTML
 *   element unless said otherwise.
 * @returns The ref to put on the library's component.
 *
 * @public
 */
export function useControlRoot(
  attrs: () => Attrs,
  isRoot: (target: object) => target is HTMLElement = (target) =>
    target instanceof HTMLElement
): ShallowRef<ComponentPublicInstance | undefined> {
  const control = shallowRef<ComponentPublicInstance>();
  useElementRef(
    () => {
      const target: unknown = control.value?.$el;
      return target && typeof target === "object" && isRoot(target)
        ? target
        : null;
    },
    () => {
      const { ref } = attrs();
      return isElementRef(ref) ? ref : undefined;
    }
  );
  return control;
}
