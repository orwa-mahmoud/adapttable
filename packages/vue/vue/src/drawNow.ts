/**
 * Draws a component's waiting changes at once. Vue draws in a microtask, which
 * a script holds back while it runs: `window.print()` reads the page before
 * the rows it asked for are in it.
 */
import { type ComponentInternalInstance, isVNode } from "vue";

/** Draws what waits below a node, whether its parent drew or not. */
function draw(node: unknown): void {
  if (Array.isArray(node)) node.forEach(draw);
  else if (isVNode(node)) {
    const { component } = node;
    if (!component) draw(node.children);
    else if (component.isMounted && !component.isUnmounted) {
      if (component.effect.dirty) component.update();
      draw(component.subTree);
    }
  }
}

/**
 * What draws a component and everything in it that waits for the next flush.
 *
 * @param component - The component being set up, if there is one.
 * @returns The drawing function; absent outside a component.
 */
export function componentDrawer(
  component: ComponentInternalInstance | null
): (() => void) | undefined {
  return component
    ? () => {
        draw(component.vnode);
      }
    : undefined;
}
