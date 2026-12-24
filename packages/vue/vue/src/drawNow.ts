/**
 * Draws a component's waiting changes at once. Vue draws in a microtask, which
 * a script holds back while it runs: `window.print()` reads the page before
 * the rows it asked for are in it.
 */
import { type ComponentInternalInstance, isVNode } from "vue";

function drawComponent(component: ComponentInternalInstance): void {
  if (!component.isMounted || component.isUnmounted) return;
  if (component.effect.dirty) component.update();
  drawInside(component.subTree);
}

/** Draws every component below a node, whether its parent drew or not. */
function drawInside(node: unknown): void {
  if (Array.isArray(node)) node.forEach(drawInside);
  else if (isVNode(node)) {
    if (node.component) drawComponent(node.component);
    else drawInside(node.children);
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
  if (!component) return undefined;
  return () => {
    drawComponent(component);
  };
}
