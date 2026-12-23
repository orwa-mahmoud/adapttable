/**
 * An element's width, kept current.
 *
 * `undefined` until the first measurement — which matters, because "not
 * measured yet" and "measured as narrow" call for opposite behaviour. A
 * table that treated the first as the second would render its narrow layout
 * for one frame on every load, and under SSR (no `ResizeObserver`) it would
 * stay there.
 */
"use no memo";

import { type RefObject, useEffect, useState } from "react";

/**
 * Track the content width of an element.
 *
 * @param ref - The element to measure.
 * @param enabled - Whether the layout uses the measurement.
 * @returns Its width in pixels, or `undefined` before the first measure.
 */
export function useElementWidth(
  ref: RefObject<HTMLElement | null>,
  enabled = true
): number | undefined {
  const [width, setWidth] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) {
      setWidth(undefined);
      return undefined;
    }
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => {
      setWidth(node.clientWidth);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => {
      observer.disconnect();
    };
  }, [enabled, ref]);

  return enabled ? width : undefined;
}
