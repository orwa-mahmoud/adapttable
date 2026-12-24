import type { Direction } from "@adapttable/core";
import { computed, type ComputedRef, shallowRef } from "vue";

/**
 * The direction of a popup drawn away from its trigger: the one it is given,
 * or the one its trigger stands in.
 *
 * @param trigger - The popup's trigger.
 * @param dir - The direction it is given, if any.
 * @returns The direction, and what reads the trigger's own.
 *
 * @public
 */
export function useInheritedDirection(
  trigger: () => HTMLElement | null | undefined,
  dir: () => Direction | undefined
): readonly [ComputedRef<Direction | undefined>, () => void] {
  const inherited = shallowRef<Direction>();
  const read = (): void => {
    const target = trigger();
    if (dir() !== undefined || !target) return;
    const direction =
      target.ownerDocument.defaultView?.getComputedStyle(target).direction;
    inherited.value =
      direction === "rtl" || direction === "ltr" ? direction : undefined;
  };
  return [computed(() => dir() ?? inherited.value), read];
}
