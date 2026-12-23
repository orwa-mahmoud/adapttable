import { computed, normalizeClass } from "vue";

import type { ElementRef } from "./attrs";
import { useElementRef } from "./useElementRef";

/**
 * Keep a host's class on a native element a UI library draws inside its own
 * wrapper, and take it back when the element or the class goes.
 */
export function useElementClass(
  target: () => Element | null | undefined,
  className: () => unknown
): void {
  const owner = computed((): ElementRef<Element> | undefined => {
    const names = normalizeClass(className()).split(/\s+/).filter(Boolean);
    if (names.length === 0) return undefined;
    let held: Element | null = null;
    let added: string[] = [];
    return (element) => {
      held?.classList.remove(...added);
      held = element;
      added = element
        ? names.filter((name) => !element.classList.contains(name))
        : [];
      element?.classList.add(...added);
    };
  });
  useElementRef(target, () => owner.value);
}
