/**
 * A body with every row, that becomes a windowed one once it is long enough.
 *
 * The window's code is asked for on demand. Until it arrives, a table mounted
 * in the browser draws its first screenful with the rest held open as space.
 * A table whose rows came with the server's HTML keeps them all until then.
 */

import {
  DEFAULT_CARD_SIZE_PX,
  DEFAULT_ROW_SIZE_PX,
  firstWindow,
  sourceCapabilities,
  VIRTUAL_OVERSCAN,
  windowByDefault,
} from "@adapttable/core/binding";
import {
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";

import type { TableChrome } from "../chrome/tableChromeContract";
import { useFeatureState } from "../features/featureState";
import { ROW_PINNING_STATE } from "../features/stateKeys";
import type { ComposedTableProps } from "../props";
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

/** Whether the table should window its rows without being asked. */
function windowsByItself<TRow>(
  chrome: BodyChrome<TRow>,
  props: ComposedTableProps<TRow>
): boolean {
  const { body, source } = chrome;
  if (body !== "desktop" && body !== "mobile") return false;
  // A cell that spans rows is drawn by its first row, which a window may cut.
  if (
    props.getCellSpan !== undefined ||
    props.columns.some((column) => column.rowSpan !== undefined)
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

/** Whether the page is being printed. A print holds every row. */
function usePrinting(armed: boolean): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const show = (next: boolean) => () => {
      flushSync(() => setPrinting(next));
    };
    const before = show(true);
    const after = show(false);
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
  const { estimateCardSize, estimateRowSize, rowKey, virtualOverscan } = props;
  const size = chrome.isMobile
    ? (estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
    : (estimateRowSize ?? DEFAULT_ROW_SIZE_PX);
  const overscan = virtualOverscan ?? VIRTUAL_OVERSCAN;
  const sourceRows = chrome.source.rows;
  return useMemo(() => {
    if (!cut) return plain;
    const first = firstWindow({
      count: scroll.length,
      estimate: () => size,
      overscan,
    });
    const rows = scroll.slice(0, first.indices.length).map((row, index) => ({
      row,
      index,
      key: rowKey(row),
      sourceIndex: pinned ? sourceRows.indexOf(row) : index,
    }));
    return {
      ...plain,
      canLoadMore: false,
      virtualization: {
        enabled: true,
        rows,
        paddingTop: 0,
        paddingBottom: first.paddingBottom,
      },
    };
  }, [cut, overscan, pinned, plain, rowKey, scroll, size, sourceRows]);
}

/** Draws the window's rows when there are some, else the rows it is given. */
function BodyRows<TRow>({
  chrome,
  fallback,
  bodies,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly fallback: ChromeBodyData<TRow>;
  readonly bodies: WindowedBodies<TRow> | undefined;
  readonly children: (body: ChromeBodyData<TRow>) => ReactNode;
}): ReactNode {
  useSyncExternalStore(
    bodies?.subscribe ?? never,
    bodies?.moves ?? noMoves,
    noMoves
  );
  const outer = useContext(RowScrollContext);
  const windowed = bodies?.read(chrome);
  return (
    <RowScrollContext.Provider value={windowed?.scrollToRow ?? outer}>
      {children(windowed?.body ?? fallback)}
    </RowScrollContext.Provider>
  );
}

const noMoves = (): number => 0;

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
  const [scrollBox, setScrollBox] = useState<HTMLElement | null>(null);
  const waiting = wanted && Window !== "failed";
  const printing = usePrinting(waiting);
  const first = useFirstScreenful(
    bodyChrome,
    props,
    plain,
    waiting && mountedInBrowser && !printing
  );
  const fallback = useMemo(
    () => (waiting ? { ...first, virtualScrollRef: setScrollBox } : first),
    [first, waiting]
  );
  const armed = waiting && Window !== undefined;
  return (
    <>
      {armed ? (
        <Window
          chrome={chrome}
          props={props}
          scrollBox={scrollBox}
          bodies={bodies}
        />
      ) : null}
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
