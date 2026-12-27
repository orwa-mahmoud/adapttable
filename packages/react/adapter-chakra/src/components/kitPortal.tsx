import { Portal, Theme } from "@chakra-ui/react";
import {
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { usePortalContainer } from "./portalContainer";

/** What every portal re-reads when a class changes anywhere in the page. */
const classListeners = new Set<() => void>();
let classObserver: MutationObserver | undefined;

/**
 * One document observer for every portal on the page. A table mounts a portal
 * per row (row action menus and tooltips), so an observer each would wake
 * once per row for every class change in the document.
 */
function watchDocumentClasses(listener: () => void): () => void {
  classListeners.add(listener);
  if (!classObserver) {
    classObserver = new MutationObserver(() => {
      for (const notify of classListeners) notify();
    });
    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true,
    });
  }
  return () => {
    classListeners.delete(listener);
    if (classListeners.size > 0) return;
    classObserver?.disconnect();
    classObserver = undefined;
  };
}

/**
 * Portaled controls need Chakra's native theme scope for both `_dark` styles
 * and semantic color tokens. Follow the host's appearance when menus, drawers,
 * and dialogs move to `document.body`, or into the table while it is
 * fullscreen, where the rest of the page is hidden.
 */
export function KitPortal({ children }: { readonly children: ReactNode }) {
  const probeRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<"dark" | "light">("light");
  const container = usePortalContainer();
  const target = useMemo(
    () => (container ? { current: container } : undefined),
    [container]
  );

  useLayoutEffect(() => {
    const probe = probeRef.current;
    if (!probe) return;
    const read = () => {
      setMode(probe.closest(".dark") ? "dark" : "light");
    };
    read();
    return watchDocumentClasses(read);
  }, []);

  return (
    <>
      <span ref={probeRef} hidden aria-hidden="true" />
      <Portal container={target}>
        <Theme
          appearance={mode}
          data-adapttable-color-mode={mode}
          style={{ display: "contents" }}
        >
          {children}
        </Theme>
      </Portal>
    </>
  );
}
