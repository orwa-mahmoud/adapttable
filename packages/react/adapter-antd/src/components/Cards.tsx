/** The table's rows as antd's cards, windowed when `virtualize` is composed. */
import {
  type CardLineItem,
  type CardsBodyProps,
  type DataTableShellResult,
  DEFAULT_CARD_SIZE_PX,
  type FeatureProps,
  FeatureSlot,
  type GroupingState,
  isBodyEligible,
  KEYED_WINDOW,
  type KeyedWindow,
  type KeyedWindowSlotProps,
  type KitTableProps,
  mobileCardListStyle,
  renderedRowsOf,
  TREE_STATE,
  type TreeState,
  useFeatureSlotFilled,
  useFeatureState,
  type VirtualTableRow,
  windowGroupedEntries,
} from "@adapttable/react/adapter";
import { type ReactNode, useCallback, useMemo, useRef } from "react";

import { AntdBodyWindow } from "../antdBodyWindow";
import { antdPinnedParts } from "../antdPinnedParts";
import { type AntdRowScroll, KeyedScrollRegistration } from "../antdRowScroll";
import { MobileCards } from "./MobileCards";

/** The table's props with what its features wrote. */
type CardTableProps<TRow> = Readonly<KitTableProps<TRow> & FeatureProps<TRow>>;

/** What the mobile card list needs to draw itself, windowed or whole. */
interface CardWindow<TRow> {
  rowEntries: readonly VirtualTableRow<TRow>[] | undefined;
  grouping: GroupingState<TRow> | undefined;
  tree: TreeState<TRow> | undefined;
  /** The place of the first entry drawn, among all of them. */
  firstEntry?: number;
  paddingTop: number;
  paddingBottom: number;
  measureElement?: (node: Element | null) => void;
  listRef: (node: HTMLElement | null) => void;
  listStyle: ReturnType<typeof mobileCardListStyle>;
}

/**
 * The box a card list scrolls in, and the callback that takes it and hands it
 * on when the list has a height of its own.
 */
function useScrollBox(
  handOn: ((node: HTMLElement | null) => void) | undefined
): readonly [
  box: { readonly current: HTMLElement | null },
  attach: (node: HTMLElement | null) => void,
] {
  const boxRef = useRef<HTMLElement | null>(null);
  const attach = useCallback(
    (node: HTMLElement | null) => {
      boxRef.current = node;
      handOn?.(node);
    },
    [handOn]
  );
  return [boxRef, attach];
}

/** Joins row ids into one comparable string; no id holds it. */
const ROW_ID_SEPARATOR = "\u0000";

/** The lists a card window reads: groups, a tree, or plain rows. */
interface CardLists<TRow> {
  readonly rows: readonly TRow[];
  readonly grouping: GroupingState<TRow> | undefined;
  readonly tree: TreeState<TRow> | undefined;
}

/**
 * The card list's entries as the window counts their lines. Whatever is not a
 * card takes a whole line, and so does a card whose detail is open; the card
 * after an extra row begins one. A tree draws one card to a line.
 */
function cardLineItems<TRow>(
  { rows, grouping, tree }: CardLists<TRow>,
  rowKey: (row: TRow) => string,
  openIds: ReadonlySet<string> | undefined,
  afterExtra: ReadonlySet<string>
): readonly CardLineItem[] {
  const isOpen = (id: string) => openIds?.has(id) === true;
  if (grouping) {
    return grouping.entries.map((entry) => ({
      key: entry.key,
      full: entry.kind !== "row" || isOpen(rowKey(entry.row)),
    }));
  }
  if (tree) return tree.entries.map(({ key }) => ({ key, full: true }));
  return rows.map((row) => {
    const key = rowKey(row);
    return { key, full: isOpen(key), startsLine: afterExtra.has(key) };
  });
}

/**
 * Window the mobile card list, when a window is on offer: the groups, the
 * tree's open rows or the plain rows, whichever the list draws.
 *
 * Desktop rows never take this path. Without `maxHeight` the cards flow in the
 * page and the page-level sentinel stays the load-more trigger. With
 * `maxHeight` the list itself is the scroll box and loads as it nears its end,
 * matching every other kit.
 *
 * The TanStack hooks arrive with `virtualize` and nowhere else, so a plain
 * antd table renders every card and never downloads them.
 */
function AntdCardWindow<TRow>({
  rows,
  grouping,
  tree,
  rowIndices,
  rowKey,
  openIds,
  scrollTarget,
  attachBox,
  props,
  printing,
  enabled,
  children,
}: Readonly<
  CardLists<TRow> & {
    /** Each row's place among all the rows, when pinned ones are apart. */
    rowIndices: ReadonlyMap<string, number> | undefined;
    rowKey: (row: TRow) => string;
    /** The rows whose detail is open. */
    openIds: ReadonlySet<string> | undefined;
    /** Where the window keeps find's scroll while it windows. */
    scrollTarget: AntdRowScroll["cards"];
    /** The table's shared scroll callback, which loads pages for a box. */
    attachBox: (node: HTMLElement | null) => void;
    props: CardTableProps<TRow>;
    /** The page is being printed, so every card is drawn. */
    printing: boolean;
    /** Whether the table draws cards a window can apply to. */
    enabled: boolean;
    children: (window: CardWindow<TRow>) => ReactNode;
  }
>): ReactNode {
  const filled = useFeatureSlotFilled(KEYED_WINDOW);
  const listStyle = mobileCardListStyle(props.maxHeight);
  const inBox = props.maxHeight != null;
  const [scrollRef, listRef] = useScrollBox(inBox ? attachBox : undefined);
  // The rows that follow an extra row, as one string: a host's inline
  // `extraRows` is a new array on every render.
  const afterExtra = (props.extraRows ?? [])
    .flatMap((extra) => extra.beforeRowId ?? [])
    .join(ROW_ID_SEPARATOR);
  // The window measures a new list of entries from the start.
  const cards = useMemo(
    () =>
      filled
        ? cardLineItems(
            { rows, grouping, tree },
            rowKey,
            openIds,
            new Set(afterExtra.split(ROW_ID_SEPARATOR))
          )
        : [],
    [afterExtra, filled, grouping, openIds, rowKey, rows, tree]
  );
  const keys = useMemo(() => cards.map((card) => card.key), [cards]);
  const whole: CardWindow<TRow> = {
    rowEntries: undefined,
    grouping,
    tree,
    paddingTop: 0,
    paddingBottom: 0,
    listRef,
    listStyle,
  };
  const windowed = ({
    indices,
    paddingTop,
    paddingBottom,
    measureElement,
  }: KeyedWindow): CardWindow<TRow> => ({
    ...whole,
    ...(grouping || tree
      ? {
          grouping: grouping && {
            ...grouping,
            entries: windowGroupedEntries(grouping.entries, indices),
          },
          tree: tree && {
            ...tree,
            entries: grouping
              ? tree.entries
              : windowGroupedEntries(tree.entries, indices),
          },
        }
      : {
          rowEntries: indices.flatMap((index) => {
            const row = rows[index];
            if (row === undefined) return [];
            const key = rowKey(row);
            return [{ row, index: rowIndices?.get(key) ?? index, key }];
          }),
        }),
    firstEntry: indices[0],
    paddingTop,
    paddingBottom,
    measureElement,
  });
  if (!filled) return <>{children(whole)}</>;
  const slotProps: KeyedWindowSlotProps = {
    keys,
    cards,
    enabled,
    estimateSize: props.estimateCardSize ?? DEFAULT_CARD_SIZE_PX,
    overscan: props.virtualOverscan,
    scrollMargin: props.virtualScrollMargin,
    getScrollElement: inBox ? () => scrollRef.current : undefined,
    listRoot: scrollRef,
    children: (window) => (
      <>
        {children(
          enabled && window.enabled && !printing ? windowed(window) : whole
        )}
        <KeyedScrollRegistration
          targetRef={scrollTarget}
          keys={keys}
          keyed={window}
        />
      </>
    ),
  };
  return <FeatureSlot slot={KEYED_WINDOW} props={slotProps} />;
}

function CardList<TRow>({
  view,
  props,
  grouping,
  printing,
  rowScroll,
}: Readonly<{
  view: DataTableShellResult<TRow>;
  props: CardTableProps<TRow>;
  grouping: GroupingState<TRow> | undefined;
  printing: boolean;
  rowScroll: AntdRowScroll;
}>) {
  const { chrome, tableProps, table } = view;
  const { source, getRowId, pinnedRows } = chrome;
  const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
  const { rowPinning, expansion, renderRowDetail } = tableProps;
  const nested = grouping !== undefined || tree !== undefined;
  const { scrollRows, ...pinned } = useMemo(
    () =>
      antdPinnedParts(nested, rowPinning, source.rows, getRowId, pinnedRows),
    [nested, rowPinning, source.rows, getRowId, pinnedRows]
  );
  // Pinned rows are drawn apart, and count where they stand among all.
  const rowIndices = useMemo(
    () =>
      rowPinning
        ? new Map(
            renderedRowsOf({
              source: { rows: source.rows },
              grouping,
              tree: tree && { entries: tree.entries },
            }).map((row, index) => [getRowId(row), index])
          )
        : undefined,
    [rowPinning, source.rows, grouping, tree, getRowId]
  );
  return (
    <div>
      <AntdCardWindow<TRow>
        rows={scrollRows}
        grouping={grouping}
        tree={tree}
        rowIndices={rowIndices}
        rowKey={getRowId}
        openIds={renderRowDetail ? expansion?.expandedIds : undefined}
        scrollTarget={rowScroll.cards}
        attachBox={tableProps.virtualScrollRef}
        props={props}
        printing={printing}
        enabled={
          props.virtualize === true &&
          isBodyEligible({ ...chrome, grouping, tree })
        }
      >
        {(cardWindow) => (
          <MobileCards
            table={table}
            cardClassName={props.classNames?.card}
            rows={chrome.editingRows}
            rowActions={tableProps.rowActions}
            rowActionsLayout={props.rowActionsLayout}
            renderRowActions={props.renderRowActions}
            confirm={chrome.confirm}
            getRowId={getRowId}
            prefetch={props.prefetch}
            onRowClick={props.onRowClick}
            rowClassName={props.rowClassName}
            isCellFlashing={props.isCellFlashing}
            rowStyle={props.rowStyle}
            rowHeight={props.rowHeight}
            tableLabel={table.getTableProps()["aria-label"]}
            compact={view.density === "compact"}
            expansion={expansion}
            editing={tableProps.editing}
            assembly={tableProps.assembly}
            renderRowDetail={renderRowDetail}
            renderCard={props.renderCard}
            summaryRow={view.chromeProps.summaryRow}
            {...cardWindow}
            rowReorder={tableProps.rowReorder}
            windowStart={tableProps.windowStart}
            cardSetSize={tableProps.cardSetSize}
            {...pinned}
            extraRows={props.extraRows}
          />
        )}
      </AntdCardWindow>
    </div>
  );
}

/** The card list of a finished table. */
export function Cards<TRow>({ view, props }: Readonly<CardsBodyProps<TRow>>) {
  return (
    <AntdBodyWindow<TRow> view={view} props={props}>
      {({ printing }, grouping, rowScroll) => (
        <CardList<TRow>
          view={view}
          props={props}
          grouping={grouping}
          printing={printing}
          rowScroll={rowScroll}
        />
      )}
    </AntdBodyWindow>
  );
}
