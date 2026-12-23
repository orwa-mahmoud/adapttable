/**
 * Measure an element's offset height — used for sticky header offset.
 *
 * Lives here so desktop assembly never imports pinned-row chrome.
 */
"use no memo";

import { useCallback, useEffect, useState } from "react";

import { useKept } from "../hooks/useKept";

export const unmeasuredElementRef = () => undefined;

/**
 * Measure an element's offset height; used for the sticky header offset.
 *
 * @param enabled - Whether the layout uses the measurement.
 * @public
 */
export function useOffsetHeight(
  enabled = true
): [(node: HTMLElement | null) => void, number] {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState(0);
  const ref = useCallback((next: HTMLElement | null) => {
    setNode(next);
    if (next) setHeight(next.getBoundingClientRect().height);
  }, []);
  useEffect(() => {
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      setHeight(node.getBoundingClientRect().height);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return useKept<[(node: HTMLElement | null) => void, number]>(
    enabled ? [ref, height] : [unmeasuredElementRef, 0]
  );
}
