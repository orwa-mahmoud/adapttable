import {
  measuredToolbarHeight,
  stickyHeaderOffset,
  stickyToolbarStyle,
} from "@adapttable/core/binding";
import {
  type CSSProperties,
  type RefCallback,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { useChangedState } from "../hooks/useChangedState";
import { useKept } from "../hooks/useKept";

export { resolveStickyToolbar } from "@adapttable/core/binding";

/**
 * Measure the toolbar and return the styles that park it at `stickyTop`,
 * plus the header inset that keeps thead from sliding under it.
 *
 * @public
 */
export function useStickyToolbarLayout(
  enabled: boolean,
  stickyTop = 0
): {
  toolbarRef: RefCallback<HTMLElement | null>;
  toolbarStyle: CSSProperties | undefined;
  headerOffset: number;
} {
  const nodeRef = useRef<HTMLElement | null>(null);
  const [height, setHeight] = useChangedState(0);

  const read = useCallback(() => {
    const node = nodeRef.current;
    if (!enabled || !node) {
      setHeight(0);
      return;
    }
    setHeight(measuredToolbarHeight(node));
  }, [enabled, setHeight]);

  const toolbarRef = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      read();
    },
    [read]
  );

  useLayoutEffect(() => {
    if (!enabled) {
      setHeight(0);
      return;
    }
    read();
    const node = nodeRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(node);
    return () => {
      ro.disconnect();
    };
  }, [enabled, read, setHeight]);

  const toolbarStyle: CSSProperties | undefined = useMemo(
    () => stickyToolbarStyle(enabled, stickyTop),
    [enabled, stickyTop]
  );

  return useKept({
    toolbarRef,
    toolbarStyle,
    headerOffset: stickyHeaderOffset(enabled, stickyTop, height),
  });
}
