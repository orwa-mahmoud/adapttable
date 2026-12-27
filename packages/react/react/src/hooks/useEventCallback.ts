import { useCallback } from "react";

import { useLatest } from "./useLatest";

/**
 * Wrap a callback in a stable identity that always invokes the latest
 * render's version, read through {@link useLatest}. Effects can call fresh props and state
 * through it without re-running when the caller passes a new closure
 * every render.
 *
 * Works across the full declared React peer range (`^18 || ^19`), unlike
 * `useEffectEvent`, which is only stable from React 19.2. Call it from
 * handlers, effects and ref callbacks, never during render.
 *
 * @typeParam TArgs - The callback's argument tuple.
 * @typeParam TReturn - The callback's return type.
 * @param callback - The callback to latch; may be a fresh closure each render.
 * @returns A stable function that always calls the latest `callback`.
 *
 * @public
 */
export function useEventCallback<TArgs extends readonly unknown[], TReturn>(
  callback: (...args: TArgs) => TReturn
): (...args: TArgs) => TReturn {
  const latest = useLatest(callback);
  return useCallback((...args: TArgs) => latest.current(...args), [latest]);
}
