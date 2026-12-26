/**
 * Row (and optional column) virtualization — `@adapttable/<kit>/virtualize`.
 *
 * The factory and the TanStack-backed body live together on this entry, so a
 * table that never imports it never carries `@tanstack/react-virtual`. The
 * body mounts in-tree through `CHROME_BODY`; the base graph never
 * reaches the hooks.
 */

import {
  CARD_LINE_ATTRIBUTE,
  type CardLineItem,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  coreVirtualize,
  lastCardLineItem,
  planCardLines,
  VIRTUAL_OVERSCAN,
} from "@adapttable/core/binding";
import { type ReactNode, useMemo } from "react";

import { useNativePrint } from "../virtual/nativePrint";
import { RowScrollContext } from "../virtual/rowScroll";
import { useCardGrid } from "../virtual/useCardGrid";
import { useKeyedVirtualizer } from "../virtual/useTableVirtualization";
import { useVirtualChromeBody } from "../virtual/useVirtualChromeBodyData";
import { useMeasuredWindowScrollMargin } from "../virtual/windowScrollMargin";
import { FEATURE_NOTICES_RENDER } from "./featureNotices";
import { slotRender } from "./providers";
import {
  CHROME_BODY,
  type ChromeBodyDraw,
  type ChromeBodySlotProps,
  KEYED_WINDOW,
  type KeyedWindowSlotProps,
} from "./slotKeys";
import type { StaticTableFeature } from "./tableFeature";

/**
 * Options the factory accepts — a boolean or the windowing knobs.
 *
 * @public
 */
export type VirtualizeOptions =
  | boolean
  | {
      virtualizeColumns?: boolean;
      estimateRowSize?: number;
      estimateCardSize?: number;
      virtualOverscan?: number;
      virtualScrollMargin?: number;
    };

/**
 * The in-tree body that calls TanStack. Mounted only when this feature
 * fills `CHROME_BODY`.
 */
function VirtualChromeBody<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeBodySlotProps<TRow>>): ReactNode {
  const { body, scrollToRow } = useVirtualChromeBody(chrome, props);
  return (
    <RowScrollContext.Provider value={scrollToRow}>
      {children(body)}
    </RowScrollContext.Provider>
  );
}

/** A list that scrolls with the page has no box to open for a print. */
const NO_BOX = (): null => null;

/** The entries of a keyed window that is not a card list. */
const NO_CARDS: readonly CardLineItem[] = [];

/**
 * The keyed window a kit that assembles its own body asks for. Mounted only
 * when this feature fills {@link KEYED_WINDOW}.
 *
 * Given `cards`, the list is windowed by the lines its grid draws, and the
 * window handed back still speaks in cards: their indexes, a measure callback
 * that knows which card begins which line, and a scroll by card.
 */
export function KeyedWindow({
  children,
  listRoot,
  cards,
  printBox,
  ...options
}: KeyedWindowSlotProps): ReactNode {
  const printing = useNativePrint(
    printBox !== undefined,
    listRoot,
    printBox ?? NO_BOX
  );
  const measured = useMeasuredWindowScrollMargin(
    options.enabled &&
      options.getScrollElement === undefined &&
      options.scrollMargin === undefined,
    listRoot
  );
  const lined = cards !== undefined;
  const grid = useCardGrid(lined && options.enabled, listRoot);
  const entries = cards ?? NO_CARDS;
  const lines = useMemo(
    () => planCardLines(entries, grid.perLine),
    [entries, grid.perLine]
  );
  const lineKeys = useMemo(() => lines.map((line) => line.key), [lines]);
  const { virtualization, scrollToIndex } = useKeyedVirtualizer({
    ...options,
    // A print draws what is loaded, and asks for no more.
    onEndReached: printing ? undefined : options.onEndReached,
    scrollMargin: options.scrollMargin ?? measured.scrollMargin,
    ...(lined
      ? {
          keys: lineKeys,
          overscan: cardLineOverscan(
            options.overscan ?? VIRTUAL_OVERSCAN,
            grid.perLine
          ),
          gap: grid.gap,
          indexAttribute: CARD_LINE_ATTRIBUTE,
          itemCount: entries.length,
          lastItemOf: (line: number) => lastCardLineItem(lines, line) ?? line,
        }
      : {}),
  });
  // One callback for one plan: a new plan asks every card for its line again.
  const measureLine = virtualization.measureElement;
  const measureCard = useMemo(
    () =>
      lined && measureLine
        ? cardLineMeasure(measureLine, lines, entries)
        : undefined,
    [entries, lined, lines, measureLine]
  );
  if (!lined) return children({ ...virtualization, scrollToIndex, printing });
  return children({
    ...cardLineWindow(lines, virtualization, measureCard),
    printing,
    scrollToIndex: (index) => {
      const line = cardLineOf(lines, index);
      if (line >= 0) scrollToIndex(line);
    },
  });
}

/** The keyed window beside the body, for a kit that draws its own body. */
const KEYED_WINDOW_RENDER = /* @__PURE__ */ slotRender(
  KEYED_WINDOW,
  (slotProps) => <KeyedWindow {...slotProps} />
);

const DRAWS = [
  /* @__PURE__ */ slotRender<ChromeBodyDraw>(CHROME_BODY, (slotProps) => (
    <VirtualChromeBody {...slotProps} />
  )),
  KEYED_WINDOW_RENDER,
  FEATURE_NOTICES_RENDER,
];

/**
 * Render only the rows in view.
 *
 * ```tsx
 * import { virtualize } from "@adapttable/mui/virtualize";
 *
 * <DataTable features={[virtualize()]} paginationMode="infinite" … />
 * ```
 *
 * @public
 */
export function virtualize(
  options: VirtualizeOptions = true
): StaticTableFeature {
  return {
    ...coreVirtualize(options),
    renders: DRAWS,
  };
}
