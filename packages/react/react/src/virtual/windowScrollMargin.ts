import { measureWindowScrollMargin } from "@adapttable/core/binding";
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import { useChangedState } from "../hooks/useChangedState";

export {
  documentOffsetTop,
  measureWindowScrollMargin,
  virtualListElement,
} from "@adapttable/core/binding";

const readElement = (ref: RefObject<Element | null> | undefined) =>
  ref?.current ?? null;

/**
 * Keep the window virtualizer's scroll margin equal to the list's document
 * offset. Call {@link UseMeasuredWindowScrollMargin.observe} with the desktop
 * scroll-box (or any ancestor of `tbody` / `cards`); the table root is a
 * fallback so mobile cards, which never attach that box, still measure.
 */
export function useMeasuredWindowScrollMargin(
  enabled: boolean,
  fallbackRoot?: RefObject<Element | null>
): {
  scrollMargin: number;
  observe: (node: HTMLElement | null) => void;
} {
  const [scrollMargin, setScrollMargin] = useChangedState(0);
  const nodeRef = useRef<HTMLElement | null>(null);

  const read = useCallback(() => {
    if (!enabled) return;
    setScrollMargin(
      measureWindowScrollMargin(nodeRef.current ?? readElement(fallbackRoot))
    );
  }, [enabled, fallbackRoot, setScrollMargin]);

  const observe = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      if (!enabled) return;
      if (node === null) {
        setScrollMargin(0);
        return;
      }
      read();
    },
    [enabled, read, setScrollMargin]
  );

  useLayoutEffect(() => {
    if (!enabled) {
      setScrollMargin(0);
      return;
    }
    read();
  }, [enabled, read, setScrollMargin]);

  // An ancestor's ref attaches after this component's layout effects, so the
  // table root is read again, and observed, once every ref is in place.
  useEffect(() => {
    if (!enabled) return;
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    const observed = nodeRef.current ?? fallbackRoot?.current;
    if (observed) ro.observe(observed);
    ro.observe(document.documentElement);
    window.addEventListener("resize", read);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [enabled, fallbackRoot, read]);

  return { scrollMargin, observe };
}
