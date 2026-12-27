/**
 * The card list every React kit draws: which cards it holds and in what
 * order, the list-item attributes each card carries, and the inputs a card's
 * memoized body compares. A kit supplies only its card host, its body and
 * the cells around extra rows and group headers.
 */

import {
  type ConfirmHandler,
  type ExtraRowKind,
  pinnedSummaryPart,
  pinnedSummaryRowId,
  pinnedSummarySideFromId,
  type RowAction,
  type RowActionsLayout,
  type RowActionsRenderer,
  type TableLabels,
  treeCardStyle,
  type TreeEntry,
} from "@adapttable/core";
import {
  CARD_CELL_STYLE,
  CARD_LINE_ATTRIBUTE,
  cardLineMark,
  cardPositionAttributes,
  EXTRA_ROW_PARTS,
  type ExtraEntry,
  FULL_LINE_STYLE,
  type GroupedFlatEntry,
  isExtraEntry,
  LINE_START_STYLE,
  orderedCardEntries,
  preparedBodyEntries,
  resolveRowStyle,
  ROW_ID_ATTRIBUTE,
  rowFlashSignature,
  rowStyleSignature,
} from "@adapttable/core/binding";
import type { CSSProperties, ReactNode } from "react";

import type { ColumnDef } from "../columnDef";
import {
  type EditableCellEditing,
  rowEditingSignature,
  rowIsDirty,
} from "../editing/editableCellController";
import type { ReactMobileCardRenderer } from "../rows/mobileCard";
import { rowClickProps } from "../rows/rowClickProps";
import { rowReorderSignature, type RowReorderState } from "../rows/rowReorder";
import type { SharedTableRenderProps } from "../tableRenderProps";
import type { MobileCardSlot } from "./mobileCardsChrome";

/**
 * What a card's memoized body receives from the list. A kit's body adds its
 * own presentation inputs and compares them with
 * {@link mobileCardPropsEqual}.
 *
 * @public
 */
export interface MobileCardBodyProps<TRow> {
  readonly row: TRow;
  readonly index: number;
  /** Stable row id, the selection and expansion key. */
  readonly id: string;
  readonly columns: readonly ColumnDef<TRow>[];
  readonly labels: Required<TableLabels>;
  readonly confirm: ConfirmHandler;
  readonly rowActions?: readonly RowAction<TRow>[];
  readonly rowActionsLayout?: RowActionsLayout;
  readonly renderRowActions?: RowActionsRenderer<TRow>;
  /** The card's class, as the kit composes it. */
  readonly className?: string;
  /** Resolved `rowStyle` and `rowHeight`, compared via `styleSignature`. */
  readonly style?: CSSProperties;
  readonly styleSignature: string;
  /** Flashing column keys, compared in place of `isCellFlashing`. */
  readonly flashSignature: string;
  readonly isCellFlashing?: (rowId: string, columnKey: string) => boolean;
  readonly selected: boolean;
  /** Whether only some of a tree row's branch is selected. */
  readonly partlySelected?: boolean;
  readonly expanded: boolean;
  /** Present only when selection is enabled. */
  readonly onToggleSelect?: (id: string) => void;
  /** Present only when expansion is enabled. */
  readonly onToggleExpand?: (id: string) => void;
  readonly renderDetail?: (row: TRow) => ReactNode;
  readonly onRowClick?: (row: TRow) => void;
  readonly measureElement?: (node: Element | null) => void;
  /**
   * The editing bundle, uncompared: its identity changes on every keystroke
   * anywhere in the table, and `editingSignature` fingerprints what this
   * card shows. A held card reads live state through the bundle's refs.
   */
  readonly editing?: EditableCellEditing<TRow>;
  /** Page rows for Tab advance, uncompared (see `editing`). */
  readonly rows: readonly TRow[];
  readonly getRowId: (row: TRow) => string;
  readonly editingSignature: string | null;
  /** This card's place in the tree, when the table is one. */
  readonly treeEntry?: TreeEntry<TRow>;
  readonly onToggleTree?: (id: string) => void;
  /** Headless reorder, uncompared; `reorderSignature` carries its churn. */
  readonly rowReorder?: RowReorderState<TRow>;
  readonly windowStart: number;
  readonly rowCount: number;
  /** Rows in the whole dataset, for `aria-setsize`. */
  readonly setSize: number;
  readonly reorderSignature: string | null;
  /** Replaces the card's body. */
  readonly renderCard?: ReactMobileCardRenderer<TRow>;
  readonly part?: string;
  readonly ariaLabel?: string;
}

/** Every body input compared with `Object.is`; the rest are fingerprinted. */
const COMPARED_BODY_PROPS: readonly (keyof MobileCardBodyProps<unknown>)[] = [
  "row",
  "index",
  "id",
  "columns",
  "labels",
  "confirm",
  "rowActions",
  "rowActionsLayout",
  "renderRowActions",
  "className",
  "styleSignature",
  "flashSignature",
  "selected",
  "partlySelected",
  "expanded",
  "onToggleSelect",
  "onToggleExpand",
  "renderDetail",
  "onRowClick",
  "measureElement",
  "editingSignature",
  "reorderSignature",
  "windowStart",
  "rowCount",
  "setSize",
  // Or a folder opens and its own chevron never turns.
  "treeEntry",
  "renderCard",
  "part",
  "ariaLabel",
];

/**
 * The `React.memo` comparator for a card body: a card re-renders only when
 * one of its visual inputs changes, so a search keystroke or another card's
 * checkbox leaves every unchanged card alone.
 *
 * @param kitProps - The kit's own body inputs to compare as well.
 *
 * @public
 */
export function mobileCardPropsEqual<
  TRow,
  TProps extends MobileCardBodyProps<TRow>,
>(
  kitProps: readonly Exclude<keyof TProps, keyof MobileCardBodyProps<TRow>>[]
): (prev: Readonly<TProps>, next: Readonly<TProps>) => boolean {
  const keys: readonly (keyof TProps)[] = [...COMPARED_BODY_PROPS, ...kitProps];
  return (prev, next) => keys.every((key) => Object.is(prev[key], next[key]));
}

/**
 * One row's card as the list hands it to the kit.
 *
 * @public
 */
export interface MobileCardEntry<TRow> {
  readonly key: string;
  readonly row: TRow;
  readonly index: number;
  /** The card is a pinned total rather than a row. */
  readonly pinned: boolean;
  readonly selected: boolean;
  /** `rowClassName`'s answer for this row. */
  readonly rowClass: string | undefined;
  /** How deep the row is nested, in a tree or in groups. */
  readonly level?: number;
  /** The list-item attributes every card host carries. */
  readonly itemProps: Record<string, unknown> & { style: CSSProperties };
  /** The memoized body's inputs. */
  readonly body: MobileCardBodyProps<TRow>;
}

/**
 * The grouping the card list reads: its entries, and the collapse and
 * show-more a group card drives.
 *
 * @public
 */
export type MobileCardGrouping<TRow> = Pick<
  NonNullable<SharedTableRenderProps<TRow>["grouping"]>,
  "entries" | "showMore"
> & { readonly collapsed: { readonly toggle: (key: string) => void } };

/**
 * A group header, footer or show-more entry in the card list.
 *
 * @public
 */
export type MobileCardGroupEntry<TRow> = Extract<
  GroupedFlatEntry<TRow>,
  { kind: "group" | "groupFooter" | "groupMore" }
>;

/**
 * What a kit draws inside the card list.
 *
 * @public
 */
export interface MobileCardSlotKit<TRow> {
  /** A row's card: its host props and its body. */
  readonly card: (entry: MobileCardEntry<TRow>) => MobileCardSlot;
  /** The cell of an extra row, with its part name and content. */
  readonly extraCell: (
    part: string,
    content: ReactNode,
    kind: ExtraRowKind
  ) => ReactNode;
  /** The kit's own props for an extra row's list item. */
  readonly extraProps?: (kind: ExtraRowKind) => Record<string, unknown>;
  /** The props of a group card's list item; a passthrough host by default. */
  readonly groupProps?: Record<string, unknown>;
  /** A group header, footer or show-more card, with the table's grouping. */
  readonly groupCard: (
    entry: MobileCardGroupEntry<TRow>,
    grouping: MobileCardGrouping<TRow>
  ) => ReactNode;
}

/**
 * What the card list reads from the table's render props.
 *
 * @public
 */
export type MobileCardListProps<TRow> = Pick<
  SharedTableRenderProps<TRow>,
  | "table"
  | "rows"
  | "getRowId"
  | "rowEntries"
  | "rowWindowed"
  | "firstEntry"
  | "pinnedTopRows"
  | "pinnedBottomRows"
  | "pinnedSummaryTop"
  | "pinnedSummaryBottom"
  | "extraRows"
  | "assembly"
  | "expansion"
  | "editing"
  | "rowReorder"
  | "windowStart"
  | "cardSetSize"
  | "measureElement"
  | "onRowClick"
  | "rowClassName"
  | "rowStyle"
  | "rowHeight"
  | "isCellFlashing"
  | "renderRowDetail"
  | "renderCard"
  | "rowActionsLayout"
  | "renderRowActions"
  | "confirm"
> & {
  readonly rowActions?: readonly RowAction<TRow>[];
  readonly grouping?: MobileCardGrouping<TRow>;
  readonly tree?: {
    readonly entries: readonly TreeEntry<TRow>[];
    readonly expansion: { readonly toggle: (id: string) => void };
  };
};

/**
 * How far a card steps in under its group: a row, and the button for more of
 * them, as far as the heading above.
 */
function cardLevel<TRow>(
  entry: Exclude<GroupedFlatEntry<TRow>, ExtraEntry>
): number {
  if (entry.kind === "row") return (entry.group?.levels.length ?? 1) - 1;
  const deeper = entry.kind === "groupMore" && entry.scope === "rows";
  return deeper ? entry.level - 1 : entry.level;
}

/** An open card takes a whole line: a detail often holds a table. */
function cardPlace(
  expanded: boolean,
  startsLine: boolean
): CSSProperties | undefined {
  if (expanded) return FULL_LINE_STYLE;
  return startsLine ? LINE_START_STYLE : undefined;
}

/** The keys of the first card after the pinned ones and the first below. */
function lineStartKeys(
  entries: readonly { readonly key: string }[],
  pinnedAbove: number,
  pinnedBelow: number
): ReadonlySet<string> {
  const starts = [
    pinnedAbove > 0 ? entries[pinnedAbove] : undefined,
    pinnedBelow > 0 ? entries[entries.length - pinnedBelow] : undefined,
  ];
  return new Set(starts.flatMap((entry) => entry?.key ?? []));
}

/**
 * The card list's slots in order: pinned totals, rows or groups, and extra
 * rows, each built by the kit from the shared entry.
 *
 * @param props - The table's render props.
 * @param kit - The kit's card, extra-row cell and group card.
 *
 * @public
 */
export function mobileCardSlots<TRow>(
  props: Readonly<MobileCardListProps<TRow>>,
  kit: MobileCardSlotKit<TRow>
): MobileCardSlot[] {
  const {
    table,
    rows,
    getRowId,
    rowEntries,
    rowWindowed,
    firstEntry,
    pinnedTopRows = [],
    pinnedBottomRows = [],
    pinnedSummaryTop = [],
    pinnedSummaryBottom = [],
    extraRows,
    assembly,
    grouping,
    tree,
    expansion: expansionState,
    editing,
    rowReorder,
    windowStart = 0,
    cardSetSize = 0,
    measureElement,
    onRowClick,
    rowClassName,
    rowStyle,
    rowHeight,
    isCellFlashing,
    renderRowDetail,
    renderCard,
    rowActions,
    rowActionsLayout,
    renderRowActions,
    confirm,
  } = props;
  const { columns, labels, selection } = table;
  // Expansion opens a detail panel; without one there is nothing to open.
  const expansion = renderRowDetail ? expansionState : undefined;

  // What a slot's element carries when the list is windowed by lines: the
  // line it begins and the callback that measures it.
  const lineOf = (key: string): Pick<MobileCardSlot, "line" | "measure"> => {
    const mark = cardLineMark(measureElement, key);
    return mark.line === undefined
      ? {}
      : { line: mark.line, measure: mark.measure };
  };

  const cardFor = (
    row: TRow,
    index: number,
    key: string,
    treeEntry?: TreeEntry<TRow>,
    sourceIndex = index,
    startsLine = false,
    level = treeEntry?.level ?? 0
  ): MobileCardSlot => {
    const side = pinnedSummarySideFromId(key);
    const pinned = side !== undefined;
    const only = <T,>(value: T | undefined): T | undefined =>
      pinned ? undefined : value;
    const id = pinned ? key : getRowId(row);
    const part = side ? pinnedSummaryPart(side) : undefined;
    const ariaLabel = pinned ? labels.pinnedSummaryRow : undefined;
    const selected = Boolean(only(selection?.isSelected)?.(id));
    const expanded = Boolean(only(expansion?.isExpanded)?.(id));
    const rowStyleValue = resolveRowStyle(rowStyle, rowHeight, row, index);
    const rowClass = rowClassName?.(row, index);
    const windowed = rowWindowed === true || cardSetSize > rows.length;
    // In a list windowed by lines only a line's first card is measured.
    const mark = cardLineMark(measureElement, key);
    return kit.card({
      key,
      row,
      index,
      pinned,
      selected,
      rowClass,
      level,
      itemProps: {
        ref: mark.measure,
        "data-index": index,
        [CARD_LINE_ATTRIBUTE]: mark.line,
        // A windowed list has only a slice of its items in the DOM, so each
        // one states where it sits and how many there are; a complete list
        // needs neither, because assistive tech can simply count.
        ...cardPositionAttributes(
          cardSetSize,
          windowStart + sourceIndex,
          windowed
        ),
        "data-adapttable-part": part ?? "card",
        [ROW_ID_ATTRIBUTE]: only(id),
        "data-stagger": "",
        "data-selected": selected ? "" : undefined,
        "aria-label": ariaLabel,
        "data-dirty": rowIsDirty(editing, id) ? "" : undefined,
        role: "listitem",
        ...rowClickProps(row, only(onRowClick), index),
        style: {
          minHeight: "max-content",
          ...CARD_CELL_STYLE,
          ...cardPlace(expanded, startsLine),
          ...treeCardStyle(level),
          ...rowStyleValue,
        },
      },
      body: {
        row,
        index,
        id,
        columns,
        labels,
        confirm,
        rowActions: only(rowActions),
        rowActionsLayout,
        renderRowActions: only(renderRowActions),
        className: rowClass,
        style: rowStyleValue,
        styleSignature: rowStyleSignature(rowStyleValue),
        flashSignature: rowFlashSignature(isCellFlashing, id, columns),
        isCellFlashing,
        selected,
        partlySelected: only(selection?.isPartlySelected)?.(id),
        expanded,
        onToggleSelect: only(selection?.toggle),
        onToggleExpand: only(expansion?.toggle),
        renderDetail: only(renderRowDetail),
        onRowClick: only(onRowClick),
        measureElement,
        editing,
        rows,
        getRowId,
        editingSignature: rowEditingSignature(editing, id),
        treeEntry: only(treeEntry),
        onToggleTree: only(tree?.expansion.toggle),
        rowReorder: only(rowReorder),
        windowStart,
        rowCount: rows.length,
        setSize: cardSetSize,
        reorderSignature: rowReorderSignature(rowReorder, id, index),
        renderCard: only(renderCard),
        part,
        ariaLabel,
      },
    });
  };

  const extraSlot = (entry: {
    key: string;
    kind: ExtraRowKind;
    render?: () => unknown;
  }): MobileCardSlot => ({
    key: entry.key,
    part: EXTRA_ROW_PARTS[entry.kind].row,
    fullLine: true,
    ...lineOf(entry.key),
    props: {
      ...(entry.kind === "separator"
        ? { role: "separator", "aria-label": labels.rowSeparator }
        : { role: "listitem" }),
      ...kit.extraProps?.(entry.kind),
    },
    content: kit.extraCell(
      EXTRA_ROW_PARTS[entry.kind].cell,
      entry.kind === "fullWidth" ? (entry.render?.() as ReactNode) : null,
      entry.kind
    ),
  });

  if (grouping) {
    const slots: MobileCardSlot[] = [];
    for (const [index, row] of pinnedSummaryTop.entries()) {
      slots.push(cardFor(row, index, pinnedSummaryRowId("top", index)));
    }
    // The first card after the pinned ones begins a line, windowed or not,
    // so the list does not shift when a spacer arrives above it.
    let startsLine = pinnedSummaryTop.length > 0;
    for (const entry of grouping.entries) {
      if (isExtraEntry(entry)) {
        slots.push(extraSlot(entry));
      } else if (
        entry.kind === "group" ||
        entry.kind === "groupFooter" ||
        entry.kind === "groupMore"
      ) {
        slots.push({
          key: entry.key,
          fullLine: true,
          level: cardLevel(entry),
          ...lineOf(entry.key),
          props: kit.groupProps ?? { "data-passthrough": "" },
          content: kit.groupCard(entry, grouping),
        });
      } else {
        slots.push(
          cardFor(
            entry.row,
            entry.index,
            entry.key,
            undefined,
            entry.index,
            startsLine,
            cardLevel(entry)
          )
        );
      }
      startsLine = false;
    }
    for (const [index, row] of pinnedSummaryBottom.entries()) {
      slots.push(
        cardFor(
          row,
          index,
          pinnedSummaryRowId("bottom", index),
          undefined,
          index,
          index === 0
        )
      );
    }
    return slots;
  }

  const entries = preparedBodyEntries(
    orderedCardEntries(
      rows,
      getRowId,
      rowEntries,
      pinnedTopRows,
      pinnedBottomRows,
      pinnedSummaryTop,
      pinnedSummaryBottom
    ),
    tree,
    firstEntry
  );
  // The first card after the pinned ones begins a line, and so does the
  // first one pinned below: windowed or not, so the list does not shift when
  // a spacer arrives between them. A tree draws no pinned cards.
  const lineStarts = tree
    ? new Set<string>()
    : lineStartKeys(
        entries,
        pinnedSummaryTop.length + pinnedTopRows.length,
        pinnedBottomRows.length + pinnedSummaryBottom.length
      );
  const flat = assembly?.insertExtraRows
    ? assembly.insertExtraRows(entries, extraRows, (entry) => entry.key)
    : entries;
  return flat.map((slot) =>
    isExtraEntry(slot)
      ? extraSlot(slot)
      : cardFor(
          slot.row,
          slot.index,
          slot.key,
          slot.treeEntry,
          slot.sourceIndex,
          lineStarts.has(slot.key)
        )
  );
}
