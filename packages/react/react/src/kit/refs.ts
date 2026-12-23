/** Hand one element to several refs. */
"use no memo";

import type { Ref, RefCallback } from "react";

/** One step of the cache: the refs seen so far lead to the next step. */
interface MergedStep {
  readonly next: WeakMap<object, MergedStep>;
  merged?: RefCallback<unknown>;
}

/** Stands in for an absent ref, so it still has a place in the key path. */
const ABSENT = {};

const mergedRoot: MergedStep = { next: new WeakMap() };

function assign(ref: Ref<unknown> | undefined, node: unknown): void {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as { current: unknown }).current = node;
}

/**
 * One ref callback that hands the element to every ref given, so a kit
 * control can take a ref from its overlay and the binding's `elementRef`.
 *
 * The same refs, in the same order, always give back the same callback, so a
 * control that calls this while rendering keeps a stable ref: React does not
 * detach and reattach the element on every render, and an overlay anchored
 * through the ref keeps its anchor.
 *
 * @param refs - The refs to fill; absent ones are skipped.
 * @returns The combined ref callback.
 *
 * @public
 */
export function mergeRefs<T>(
  ...refs: readonly (Ref<T> | undefined)[]
): RefCallback<T> {
  let step = mergedRoot;
  for (const ref of refs) {
    const key: object = ref ?? ABSENT;
    let next = step.next.get(key);
    if (next === undefined) {
      next = { next: new WeakMap() };
      step.next.set(key, next);
    }
    step = next;
  }
  step.merged ??= (node) => {
    for (const ref of refs) assign(ref, node);
  };
  return step.merged;
}
