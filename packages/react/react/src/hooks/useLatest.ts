import { useInsertionEffect, useRef } from "react";

/**
 * The value of the last committed render, for a handler, an effect or a ref
 * callback that must read it without depending on it.
 *
 * It is written in an insertion effect: ahead of every ref callback and
 * layout effect of the same commit, and never by a render React discards.
 * Never read it during render, where it is still the previous value.
 *
 * @param value - This render's value.
 * @returns A stable object whose `current` is the committed value.
 *
 * @public
 */
export function useLatest<T>(value: T): { readonly current: T } {
  const latest = useRef(value);
  useInsertionEffect(() => {
    latest.current = value;
  });
  return latest;
}
