/**
 * Header-filter overlay session — the React binding.
 *
 * Core's overlay model owns the session: the overlay stays open while the
 * field is incomplete, ignores nested kit dropdowns as "outside", and
 * optionally dismisses once a complete value is written (`closeOnSelect`).
 * This module holds the shared open state in React context for kits whose
 * headers remount on writes, and wires the model to React.
 */

import {
  bindHeaderFilterDismiss as bindNeutralDismiss,
  type FilterDef,
  type FilterTypeRegistry,
  type HeaderFilterOpenHost,
  type OverlayDismissOptions,
} from "@adapttable/core";
import {
  createHeaderFilterOverlay,
  focusedElement,
  HEADER_FILTER_SESSION_ATTR,
  headerFilterInsideSelector,
  isHeaderFilterOpen,
  watchOverlayDismiss,
} from "@adapttable/core/binding";
import {
  createContext,
  createElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { useKept } from "../hooks/useKept";
import { leaveEscapeToOpenList } from "../overlays/openList";
import type { FilterFormSource } from "./filterForm";

export {
  headerFilterFieldIsComplete,
  type HeaderFilterOpenHost,
} from "@adapttable/core";
export { HEADER_FILTER_SESSION_ATTR as SESSION_ATTR } from "@adapttable/core/binding";

/**
 * Props that keep one header filter's overlay session together.
 *
 * @public
 */
export interface HeaderFilterSessionProps {
  /** Ties the trigger and its overlay to one editing session. */
  readonly [HEADER_FILTER_SESSION_ATTR]: string;
}

/**
 * Context filled by {@link HeaderFilterOpenProvider}.
 *
 * @public
 */
export const HeaderFilterOpenContext =
  /* @__PURE__ */ createContext<HeaderFilterOpenHost | null>(null);

/**
 * Hold header-filter open state above kit headers that remount on writes.
 *
 * @public
 */
export function HeaderFilterOpenProvider({
  children,
}: {
  readonly children: ReactNode;
}): ReactNode {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const value = useMemo(() => ({ openKey, setOpenKey }), [openKey]);
  return createElement(HeaderFilterOpenContext.Provider, { value }, children);
}

/**
 * Wrap a filter source so a complete write can dismiss the overlay.
 * Off unless `closeOnSelect` is true — the default is stay open.
 *
 * @public
 */
export function bindHeaderFilterDismiss<TRow>(
  source: FilterFormSource<TRow>,
  options: {
    def: FilterDef<TRow>;
    closeOnSelect?: boolean;
    dismiss: () => void;
    registry?: FilterTypeRegistry;
  }
): FilterFormSource<TRow> {
  return bindNeutralDismiss(source, options);
}

/**
 * Dismiss on a true outside press or Escape. Nested kit dropdowns (and a
 * focused native `<select>` whose OS list is open) are not outside; `options`
 * adds nodes no selector names, a nested dropdown that takes Escape first,
 * and what follows an Escape.
 *
 * @public
 */
export function usePointerDismiss(
  open: boolean,
  dismiss: () => void,
  insideSelector: string,
  options?: OverlayDismissOptions
): void {
  // Read on each event, so a caller's inline options never re-subscribe.
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const nestedSelector = options?.nestedSelector;
  useEffect(() => {
    if (!open) return undefined;
    const stopLeaving = leaveEscapeToOpenList();
    const stopWatching = watchOverlayDismiss(
      document,
      insideSelector,
      dismiss,
      {
        contains: (node) => latest.current?.contains?.(node) === true,
        nestedSelector,
        afterEscape: () => latest.current?.afterEscape?.(),
      }
    );
    return () => {
      stopLeaving();
      stopWatching();
    };
  }, [open, dismiss, insideSelector, nestedSelector]);
}

/**
 * Whether the focus is this session's to hand on: inside it, in a dropdown it
 * opened, or nowhere. Two copies of a header share one open state, and only
 * the copy that holds the focus answers for it.
 */
function holdsFocus(sessionId: string, nestedSelector?: string): boolean {
  const active = focusedElement();
  if (active === null || active === document.body) return true;
  const own = `[${HEADER_FILTER_SESSION_ATTR}="${sessionId}"]`;
  return (
    active.closest(nestedSelector ? `${own},${nestedSelector}` : own) !== null
  );
}

/**
 * What follows an Escape in each open copy of a header, by the setter of the
 * open state the copies share. One Escape closes them all, and the copy that
 * hears it need not be the one that holds the focus.
 */
const openCopies = /* @__PURE__ */ new WeakMap<object, Set<() => void>>();

/** The mounted sessions of each table, by the setter of its open state. */
const tableSessions = /* @__PURE__ */ new WeakMap<object, Set<string>>();

/**
 * Close on a press in another table's header filter. To a table that shares
 * one open state every session counts as inside, as each may be a copy of its
 * own; only the ones it mounted are. Heard ahead of the pressed control, which
 * may keep the press from the page.
 */
function useOtherTablesPress(
  open: boolean,
  dismiss: () => void,
  shared: object | undefined,
  id: string
): void {
  useEffect(() => {
    if (shared === undefined) return undefined;
    const own = tableSessions.get(shared) ?? new Set<string>();
    tableSessions.set(shared, own.add(id));
    return () => {
      own.delete(id);
    };
  }, [shared, id]);
  useEffect(() => {
    if (!open || shared === undefined) return undefined;
    const onPress = ({ target }: MouseEvent): void => {
      if (!(target instanceof Element)) return;
      const pressed = target
        .closest(`[${HEADER_FILTER_SESSION_ATTR}]`)
        ?.getAttribute(HEADER_FILTER_SESSION_ATTR);
      if (pressed == null || tableSessions.get(shared)?.has(pressed)) return;
      dismiss();
    };
    document.addEventListener("mousedown", onPress, true);
    return () => {
      document.removeEventListener("mousedown", onPress, true);
    };
  }, [open, dismiss, shared]);
}

/**
 * Open state + a source that honours {@link bindHeaderFilterDismiss}.
 * `afterEscape` runs once an Escape has closed the overlay and the header is
 * drawn without it, unless the focus sits elsewhere on the page.
 *
 * @public
 */
export function useHeaderFilterOverlay<TRow>(
  props: {
    source: FilterFormSource<TRow>;
    def: FilterDef<TRow>;
    closeOnSelect?: boolean;
    registry?: FilterTypeRegistry;
  },
  options?: {
    nestedSelector?: string;
    pointerDismiss?: boolean;
    afterEscape?: () => void;
  }
): {
  open: boolean;
  setOpen: (open: boolean) => void;
  source: FilterFormSource<TRow>;
  sessionProps: HeaderFilterSessionProps;
  resetKey: number;
} {
  const rawId = useId();
  const id = rawId.replaceAll(":", "");
  const persistKey = props.def.key;
  const host = useContext(HeaderFilterOpenContext);
  const [controller] = useState(() =>
    createHeaderFilterOverlay({ key: persistKey, host })
  );
  controller.configure({ key: persistKey, host });
  const { localOpen, resetKey } = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot
  );
  const open = isHeaderFilterOpen(host, persistKey, localOpen);
  const sessionProps = useMemo(
    () => ({ [HEADER_FILTER_SESSION_ATTR]: id }),
    [id]
  );
  const source = bindHeaderFilterDismiss(props.source, {
    def: props.def,
    closeOnSelect: props.closeOnSelect === true,
    dismiss: controller.dismiss,
    registry: props.registry,
  });
  const escaped = useRef(false);
  const nestedSelector = options?.nestedSelector;
  const shared = host?.setOpenKey;
  const noteEscape = useCallback(() => {
    escaped.current = holdsFocus(id, nestedSelector);
  }, [id, nestedSelector]);
  useEffect(() => {
    if (!open || shared === undefined) return undefined;
    const copies = openCopies.get(shared) ?? new Set<() => void>();
    openCopies.set(shared, copies.add(noteEscape));
    return () => {
      copies.delete(noteEscape);
    };
  }, [open, shared, noteEscape]);
  const dismissible = open && options?.pointerDismiss !== false;
  useOtherTablesPress(dismissible, controller.dismiss, shared, id);
  usePointerDismiss(
    dismissible,
    controller.dismiss,
    headerFilterInsideSelector({
      sessionId: id,
      sharedHost: host != null,
      nestedSelector,
    }),
    {
      afterEscape: () => {
        const copies = shared && openCopies.get(shared);
        for (const note of copies ?? [noteEscape]) note();
      },
    }
  );
  const afterEscape = options?.afterEscape;
  useEffect(() => {
    if (!escaped.current) return;
    escaped.current = false;
    afterEscape?.();
  }, [open, resetKey, afterEscape]);
  return useKept({
    open,
    setOpen: controller.setOpen,
    source,
    sessionProps,
    resetKey,
  });
}
