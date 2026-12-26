import {
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  onUpdated,
  watch,
} from "vue";

import type { ElementRef } from "./attrs";
import { requireScope } from "./store";

/** Own a native target for one setup scope, including callback replacement. */
export function useElementRef<TElement extends Element>(
  target: () => TElement | null | undefined,
  owner: () => ElementRef<TElement> | null | undefined
): void {
  requireScope("useElementRef");
  let currentTarget: TElement | null = null;
  let currentOwner: ElementRef<TElement> | null = null;
  let active = true;

  function release(): void {
    const previousOwner = currentOwner;
    const previousTarget = currentTarget;
    currentOwner = null;
    currentTarget = null;
    if (previousTarget !== null) previousOwner?.(null);
  }

  function reconcile(): void {
    if (!active) return;
    const nextTarget = target() ?? null;
    const nextOwner = owner() ?? null;
    if (nextTarget === currentTarget && nextOwner === currentOwner) return;
    release();
    if (!active) return;
    currentTarget = target() ?? null;
    currentOwner = owner() ?? null;
    if (currentTarget !== null) currentOwner?.(currentTarget);
  }

  onScopeDispose(() => {
    active = false;
    release();
  });
  const follow = () =>
    watch([target, owner], reconcile, { immediate: true, flush: "post" });
  if (!getCurrentInstance()) {
    // A bare scope has no update to hear of an owner from.
    follow();
    return;
  }
  // A component's owner arrives with its props, and a change of props ends
  // in an update. So there is nothing to follow until an owner is there:
  // a table of many wrapped cells and controls, none of which was asked for
  // its element, makes no watcher for any of them.
  let following = false;
  const update = () => {
    if (!following && owner()) {
      following = true;
      follow();
    }
    // Public component roots can change without changing instance identity.
    reconcile();
  };
  if (owner()) {
    following = true;
    follow();
  }
  onMounted(update);
  onUpdated(update);
}
