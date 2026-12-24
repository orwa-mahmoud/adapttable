/**
 * A body with every row, that becomes a windowed one once it is long enough.
 *
 * The window's code is asked for on demand. Until it arrives, a table mounted
 * in the browser draws its first screenful with the rest held open as space.
 * A table whose rows came with the server's HTML keeps them all until then.
 */

import { sourceCapabilities } from "@adapttable/core";
import {
  BUILT_IN_VIEW_MODES,
  estimateBodyItemSize,
  firstWindow,
  VIRTUAL_OVERSCAN,
  windowByDefault,
} from "@adapttable/core/binding";
import {
  createElement,
  memo,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";

import { drawnColumns } from "../chrome/drawnColumns";
import type { TableChrome } from "../chrome/tableChromeContract";
import { useFeatureState, useFeatureStates } from "../features/featureState";
import { ROW_PINNING_STATE } from "../features/stateKeys";
import type { ComposedTableProps } from "../props";
import type { AutoWindowProps } from "./AutoWindow";
import {
  type BodyChrome,
  type ChromeBodyData,
  useBodyChrome,
  usePinnedScrollRows,
} from "./chromeBodyShared";
import { RowScrollContext } from "./rowScroll";
import { usePlainChromeBodyData } from "./usePlainChromeBodyData";
import { createWindowedBodies, type WindowedBodies } from "./windowedBodies";
import {
  loadedWindow,
  loadWindow,
  onWindowLoaded,
  serverWindow,
} from "./windowLoader";

const never = (): (() => void) => () => undefined;

/** Whether this table was mounted in the browser, not from server HTML. */
function useMountedInBrowser(): boolean {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false
  );
  const [fromTheStart] = useState(inBrowser);
  return fromTheStart;
}

/** Whether a host's own layout is drawn in the place of the rows. */
function hostDrawsRows<TRow>({ views }: TableChrome<TRow>): boolean {
  return (
    views !== undefined &&
    !BUILT_IN_VIEW_MODES.some((mode) => mode === views.mode)
  );
}

/** Whether the table should window its rows without being asked. */
function windowsByItself<TRow>(
  chrome: BodyChrome<TRow>,
  props: ComposedTableProps<TRow>
): boolean {
  const { body, source } = chrome;
  if (body !== "desktop" && body !== "mobile") return false;
  // A host's layout draws every row, so nothing would be windowed by it.
  if (hostDrawsRows(chrome)) return false;
  // A cell that spans rows is drawn by its first row, which a window may cut.
  if (
    props.getCellSpan !== undefined ||
    drawnColumns(chrome).some((column) => column.rowSpan !== undefined)
  )
    return false;
  return windowByDefault({
    binding: "react",
    layout: body,
    rowCount: source.rows.length,
    explicit: props.virtualize,
    paged: chrome.isPaged,
    grouped: chrome.grouping !== undefined,
    tree: chrome.tree !== undefined,
    fullDataset: sourceCapabilities(source).fullDataset,
  });
}

/** A listener that puts a value on screen before the event goes on. */
const flushTo =
  <T,>(set: (next: T) => void, next: T) =>
  (): void =>
    flushSync(() => set(next));

/** Whether the page is being printed. A print holds every row. */
function usePrinting(armed: boolean): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const before = flushTo(setPrinting, true);
    const after = flushTo(setPrinting, false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [armed]);
  return armed && printing;
}

/** The plain body, cut to its first screenful while the window loads. */
function useFirstScreenful<TRow>(
  chrome: BodyChrome<TRow>,
  props: ComposedTableProps<TRow>,
  plain: ChromeBodyData<TRow>,
  cut: boolean
): ChromeBodyData<TRow> {
  const { scroll } = usePinnedScrollRows(chrome, props.rowKey);
  const pinned = useFeatureState(ROW_PINNING_STATE)?.state !== undefined;
  const { rowKey } = props;
  const sourceRows = chrome.source.rows;
  return useMemo(() => {
    if (!cut) return plain;
    const first = firstWindow({
      count: scroll.length,
      estimate: estimateBodyItemSize(chrome, props, scroll),
      overscan: props.virtualOverscan ?? VIRTUAL_OVERSCAN,
    });
    const rows = scroll.slice(0, first.indices.length).map((row, index) => ({
      row,
      index,
      key: rowKey(row),
      sourceIndex: pinned ? sourceRows.indexOf(row) : index,
    }));
    return {
      ...plain,
      preparedRows: undefined,
      canLoadMore: false,
      virtualization: {
        enabled: true,
        rows,
        paddingTop: 0,
        paddingBottom: first.paddingBottom,
      },
    };
  }, [chrome, cut, pinned, plain, props, rowKey, scroll, sourceRows]);
}

interface BodyRowsProps<TRow> {
  readonly chrome: TableChrome<TRow>;
  readonly fallback: ChromeBodyData<TRow>;
  readonly bodies: WindowedBodies<TRow> | undefined;
  readonly children: (body: ChromeBodyData<TRow>) => ReactNode;
}

function BodyRowsDraw<TRow>({
  chrome,
  fallback,
  bodies,
  children,
}: BodyRowsProps<TRow>): ReactNode {
  const windowed = useSyncExternalStore(
    bodies?.subscribe ?? never,
    () => bodies?.read(chrome),
    () => undefined
  );
  const outer = useContext(RowScrollContext);
  return (
    <RowScrollContext.Provider value={windowed?.scrollToRow ?? outer}>
      {children(windowed?.body ?? fallback)}
    </RowScrollContext.Provider>
  );
}

/**
 * Draws the window's rows when there are some, else the rows it is given.
 * Kept while its props are, so finding the scroll box does not draw them again.
 */
const BodyRows = memo(BodyRowsDraw) as typeof BodyRowsDraw;

/**
 * The body of a table that composed no window of its own.
 *
 * @param input - The table, and what draws the rows.
 */
export function AutoWindowBody<TRow>({
  chrome,
  props,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly props: ComposedTableProps<TRow>;
  readonly children: (body: ChromeBodyData<TRow>) => ReactNode;
}): ReactNode {
  const plain = usePlainChromeBodyData(chrome, props);
  const bodyChrome = useBodyChrome(chrome);
  const featureStates = useFeatureStates();
  const mountedInBrowser = useMountedInBrowser();
  const wanted = windowsByItself(bodyChrome, props);
  const Window = useSyncExternalStore(
    onWindowLoaded,
    loadedWindow,
    serverWindow
  );
  useEffect(() => {
    if (wanted) loadWindow();
  }, [wanted]);
  const [bodies] = useState(() => createWindowedBodies<TRow>());
  // The box stays known once the windowed body takes its ref over.
  const [scrollBox, setScrollBox] = useState<HTMLElement | null>(null);
  const keepScrollBox = useCallback((node: HTMLElement | null) => {
    if (node) setScrollBox(node);
  }, []);
  const waiting = wanted && Window !== "failed";
  const printing = usePrinting(waiting);
  const first = useFirstScreenful(
    bodyChrome,
    props,
    plain,
    waiting && mountedInBrowser && !printing
  );
  const fallback = useMemo(
    () => (waiting ? { ...first, virtualScrollRef: keepScrollBox } : first),
    [first, keepScrollBox, waiting]
  );
  // A window over a scroll box starts once there is a box to measure.
  const armed =
    waiting &&
    Window !== undefined &&
    (props.maxHeight == null || scrollBox !== null);
  return (
    <>
      {armed
        ? createElement<AutoWindowProps<TRow>>(Window, {
            chrome,
            props,
            scrollBox,
            bodies,
            featureStates,
          })
        : null}
      <BodyRows
        chrome={chrome}
        fallback={fallback}
        bodies={armed ? bodies : undefined}
      >
        {children}
      </BodyRows>
    </>
  );
}
