/** The native element under a library's component, for the ref its attributes carry. */
import { type ComponentPublicInstance, shallowRef } from "vue";

import type { Attrs } from "../attrs";
import { isElementRef } from "../layout/overlayFocus";
import { useElementRef } from "../useElementRef";

type Target = Element | ComponentPublicInstance | null;

/**
 * The HTML element of a component, or the element itself.
 *
 * @param target - What a template ref received.
 * @returns The element, or `null` for a component without one.
 *
 * @public
 */
export function targetElement(target: Target): HTMLElement | null {
  if (!target) return null;
  const element: unknown = "$el" in target ? target.$el : target;
  return typeof HTMLElement !== "undefined" && element instanceof HTMLElement
    ? element
    : null;
}

/** What {@link useTargetAttrs} hands a kit. @public */
export interface TargetAttrs {
  /** The attributes to put on the component, with a ref that stays the same. */
  (): Record<string, unknown>;
  /** The component's element now. */
  readonly element: () => HTMLElement | null;
}

/**
 * Attributes for a library's component whose `ref` is meant for its element.
 * One setup scope follows the element, so the caller's `ref` is told of it once
 * however often the component is drawn.
 *
 * @param attrs - The attributes a control was given.
 * @returns The attributes to draw with.
 *
 * @public
 */
export function useTargetAttrs(attrs: () => Attrs): TargetAttrs {
  const target = shallowRef<Target>(null);
  const element = (): HTMLElement | null => targetElement(target.value);
  useElementRef(element, () => {
    const { ref } = attrs();
    return isElementRef(ref) ? ref : undefined;
  });
  const capture = (component: Target): void => {
    target.value = component;
  };
  return Object.assign(() => ({ ...attrs(), ref: capture }), { element });
}
