import { computed, getCurrentInstance, normalizeClass, onUpdated } from "vue";

import type { ElementRef } from "./attrs";
import { useElementRef } from "./useElementRef";

/**
 * Keep a host's class on a native element a UI library draws inside its own
 * wrapper, and take it back when the element or the class goes. A library
 * that writes its own class on the element again leaves the host's in place.
 */
export function useElementClass(
  target: () => Element | null | undefined,
  className: () => unknown
): void {
  let held: Element | null = null;
  let wanted: readonly string[] = [];
  let added: string[] = [];
  const keep = (): void => {
    const element = held;
    if (!element) return;
    const missing = wanted.filter((name) => !element.classList.contains(name));
    element.classList.add(...missing);
    added = [...new Set([...added, ...missing])];
  };
  const owner = computed((): ElementRef<Element> | undefined => {
    const names = normalizeClass(className()).split(/\s+/).filter(Boolean);
    if (names.length === 0) return undefined;
    return (element) => {
      held?.classList.remove(...added);
      held = element;
      wanted = names;
      added = [];
      keep();
    };
  });
  useElementRef(target, () => owner.value);
  if (getCurrentInstance()) onUpdated(keep);
}
