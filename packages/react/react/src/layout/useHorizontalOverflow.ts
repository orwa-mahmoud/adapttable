"use no memo";

import { useCallback, useRef, useState } from "react";

import { useKept } from "../hooks/useKept";

/**
 * Result of {@link useHorizontalOverflow}.
 *
 * @public
 */
export interface HorizontalOverflow<E extends HTMLElement> {
  /** Callback ref for the wrapper element to measure. */
  ref: (node: E | null) => void;
  /** True while the wrapper's content is wider than the wrapper. */
  overflowing: boolean;
  /** The wrapper's inner width in px, `undefined` until measured. */
  boxWidth: number | undefined;
}

/**
 * Whether an element's content overflows it horizontally, kept current via
 * `ResizeObserver`. Adapters use it to turn the table wrapper into a
 * horizontal scroller ONLY when the table is actually wider than its
 * container — an unconditional `overflow-x: auto` would make the wrapper a
 * scroll container and trap page-scroll sticky headers even when nothing
 * overflows. Under SSR (no `ResizeObserver`) it stays `false`.
 *
 * @public
 */
export function useHorizontalOverflow<
  E extends HTMLElement,
>(): HorizontalOverflow<E> {
  const [overflowing, setOverflowing] = useState(false);
  const [boxWidth, setBoxWidth] = useState<number | undefined>(undefined);
  const observerRef = useRef<ResizeObserver | null>(null);
  const nodeRef = useRef<E | null>(null);
  // The last values handed to React. A callback ref runs again whenever its
  // owner hands a new function, and a state write from the commit phase
  // renders again even when the value is the same; writing only on change
  // keeps a re-attached ref from rendering the table in a loop.
  const lastRef = useRef<{ overflowing: boolean; boxWidth?: number }>({
    overflowing: false,
  });
  const ref = useCallback((node: E | null) => {
    if (node !== null && node === nodeRef.current) return;
    observerRef.current?.disconnect();
    observerRef.current = null;
    nodeRef.current = node;
    if (!node || typeof ResizeObserver === "undefined") return;
    const measure = (): void => {
      // +1 absorbs sub-pixel rounding so the scroller never flickers on.
      const nextOverflowing = node.scrollWidth > node.clientWidth + 1;
      const nextWidth = node.clientWidth;
      const last = lastRef.current;
      if (last.overflowing !== nextOverflowing) {
        last.overflowing = nextOverflowing;
        setOverflowing(nextOverflowing);
      }
      if (last.boxWidth !== nextWidth) {
        last.boxWidth = nextWidth;
        setBoxWidth(nextWidth);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    // The table's width changes (columns shown/hidden/resized) move
    // scrollWidth without resizing the wrapper itself — observe it too. A kit
    // may draw a stylesheet before the table or wrap it, so the table is
    // looked up rather than taken as the first child.
    const content = node.querySelector("table") ?? node.firstElementChild;
    if (content) observer.observe(content);
    observerRef.current = observer;
    measure();
  }, []);
  return useKept({ ref, overflowing, boxWidth });
}
