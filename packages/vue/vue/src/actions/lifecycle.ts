/** Framework resource ownership only; interaction state stays in core. */
import { isFromPopup } from "@adapttable/core/binding";
import type { FeatureMountContext } from "@adapttable/vue";
import { onScopeDispose, watch } from "vue";
export function featureActivity<TRow>(
  context: FeatureMountContext<TRow>
): () => boolean {
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  return () => !disposed && context.active.value;
}
export function connectWhileActive<TRow>(
  context: FeatureMountContext<TRow>,
  connect: () => () => void
): void {
  watch(
    context.active,
    (active, _old, onCleanup) => {
      if (active) onCleanup(connect());
    },
    { immediate: true, flush: "sync" }
  );
}
/**
 * Whether a key was pressed in a menu, a dialog or a panel that does not hold
 * the table: one drawn inside the table, or put elsewhere on the page. It
 * answers its own keys.
 *
 * @param root - The table's root.
 * @param target - Where the key was pressed.
 */
export function isFromOtherPopup(root: Element, target: unknown): boolean {
  if (!(target instanceof Node)) return false;
  let around: Element | null = root;
  while (around && !around.contains(target)) around = around.parentElement;
  return isFromPopup(around, target);
}
export function ownsTableEvent(root: HTMLElement, event: Event): boolean {
  const target = event.target;
  return (
    target instanceof Element &&
    target.closest('[data-adapttable-part="root"]') === root &&
    // A panel drawn inside the table answers its own keys.
    !isFromPopup(root, target) &&
    !event.defaultPrevented
  );
}
