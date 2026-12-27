import { type RefObject, useCallback, useRef, useState } from "react";

/**
 * State for what an observer, a timer or an effect reads again and again,
 * written only when the value moved.
 *
 * React keeps a write of the same value queued. The next click renders at a
 * higher priority, leaves that write behind, and then runs the whole
 * component once more for nothing. A table reads its own size on mount, so
 * its first update would pay for a second pass.
 *
 * @param initial - The first value.
 * @returns The value, a stable setter, and the value last written, for a
 *   reader that builds the next one from it.
 */
export function useChangedState<T>(
  initial: T
): [T, (next: T) => void, Readonly<RefObject<T>>] {
  const [value, setValue] = useState(initial);
  const last = useRef(initial);
  const write = useCallback((next: T) => {
    if (Object.is(next, last.current)) return;
    last.current = next;
    setValue(() => next);
  }, []);
  return [value, write, last];
}
