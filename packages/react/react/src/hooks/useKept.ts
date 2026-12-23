"use no memo";

import { shallowEqualByKeys } from "@adapttable/core/binding";
import { useState } from "react";

function createKeeper<T extends object>(): (next: T) => T {
  let kept: T | undefined;
  return (next) => {
    const keys = Object.keys(next) as (keyof T)[];
    if (
      kept === undefined ||
      Object.keys(kept).length !== keys.length ||
      !shallowEqualByKeys(keys, kept, next)
    ) {
      kept = next;
    }
    return kept;
  };
}

/**
 * Hands back the previous object while every entry of the next one is the
 * same, so a host can name a hook's whole result as an effect dependency or
 * pass it to a memoized component.
 *
 * @param next - The result this render built.
 * @returns The first of the equal results.
 */
export function useKept<T extends object>(next: T): T {
  const [keep] = useState(() => createKeeper<T>());
  return keep(next);
}
