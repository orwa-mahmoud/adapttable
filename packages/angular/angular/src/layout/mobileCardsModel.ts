import {
  type Attrs,
  type CellContext,
  type ColumnDef,
  type DataTable,
  type DataTableClassNames,
  type MobileCardContext,
  type MobileCardField,
  type MobileCardRenderer,
  type SelectionState,
} from "@adapttable/angular";
import { type TableLabels, treeCardStyle } from "@adapttable/core";
import {
  CARD_CELL_STYLE,
  CARD_LINE_ATTRIBUTE,
  cardListStyle,
  EDITABLE_CELL,
  EXPAND_TOGGLE,
  EXTRA_ROW_PARTS,
  FULL_LINE_STYLE,
  GROUP_HEADER_CARD,
  LINE_START_STYLE,
  mobileCardListStyle,
  resolveMobileLabel,
  ROW_EDIT_ACTIONS,
  ROW_REORDER_BUTTONS,
  TREE_TOGGLE,
} from "@adapttable/core/binding";
import {
  computed,
  Directive,
  type TemplateRef,
  ViewChild,
} from "@angular/core";

import { resolveRenderer } from "../cell";
import { type RowReorderState } from "../rows/rowReorder";
import { type RowReorderButtonsProps } from "../rows/rowReorderHandle";
import { type TableRowDetail } from "../tree/tableRowDetail";
import { type TreeToggleProps } from "../tree/treeToggle";
import { keepRecent, readRecent, recentLimit } from "./recentCache";
import { AdaptTableSurface } from "./tableSurface";
import { type BodyRow } from "./tableSurfaceHost";
import { readWindowMath } from "./windowMathSlot";

/** What a slot's element carries when the list is not windowed by lines. */
const NO_LINE: Attrs = {};

/** What the list draws for one row's card. */
interface CardBody<TRow> {
  readonly attrs: Attrs;
  readonly context: MobileCardContext<TRow>;
  readonly content: ReturnType<typeof resolveRenderer<MobileCardContext<TRow>>>;
  /**
   * The row's title: its first field without a label. Absent for a pinned
   * total and for a card the host draws itself.
   */
  readonly title: MobileCardField<TRow> | undefined;
  /** The fields without the title. */
  readonly fields: readonly MobileCardField<TRow>[];
}

/**
 * Which cards begin a line, read in the order the list draws them. The first
 * card after the pinned ones does, and so does the first one pinned below,
 * windowed or not: the list does not shift when a spacer arrives between them.
 */
class CardLines {
  private pinnedAbove = false;
  private scrolled = false;
  private below = false;

  /** Pass a heading or an extra row, which scrolls with the list. */
  passOther(): void {
    this.scrolled = true;
  }

  /** Pass a card; the answer is whether it begins a line. */
  passCard(pinned: boolean): boolean {
    if (!pinned) {
      const first = this.pinnedAbove && !this.scrolled;
      this.scrolled = true;
      return first;
    }
    const firstBelow = this.scrolled && !this.below;
    if (this.scrolled) this.below = true;
    else this.pinnedAbove = true;
    return firstBelow;
  }
}

/** What every card of one list reads. */
interface CardList<TRow> {
  readonly table: DataTable<TRow>;
  readonly columns: readonly ColumnDef<TRow>[];
  /** The template that draws a field's value. */
  readonly value: TemplateRef<CellContext<TRow>> | undefined;
  readonly render: MobileCardRenderer<TRow> | undefined;
  readonly className: string | undefined;
  readonly selection: Pick<SelectionState, "isSelected"> | undefined;
  readonly detail: TableRowDetail<TRow> | undefined;
}

/** A card's fields: each column's label, and its value drawn by `value`. */
function cardFields<TRow>(
  { table, columns, value }: CardList<TRow>,
  entry: BodyRow<TRow>
): readonly MobileCardField<TRow>[] {
  if (value === undefined) return [];
  return columns.map((column) => ({
    column,
    label: resolveMobileLabel(column),
    value,
    context: {
      $implicit: entry.row,
      row: entry.row,
      rowIndex: entry.index,
      column,
      value: table.cellValue(column, entry.row),
      summary: entry.summary === true,
    },
  }));
}

/** Where a card sits in its line. */
function linePlace(
  expanded: boolean,
  startsLine: boolean
): Readonly<Record<string, string>> | undefined {
  // An open card takes a whole line: a detail often holds a table.
  if (expanded) return FULL_LINE_STYLE;
  return startsLine ? LINE_START_STYLE : undefined;
}

/** The card element's attributes, with its class, place and tree indent. */
function cardBodyAttrs<TRow>(
  entry: BodyRow<TRow>,
  className: string | undefined,
  place: Readonly<Record<string, string>> | undefined
): Attrs {
  const attrs = entry.cardAttrs;
  const level = entry.summary === true ? 0 : (entry.treeEntry?.level ?? 0);
  return {
    ...attrs,
    class: [className, attrs.class].filter(Boolean).join(" ") || undefined,
    style: {
      ...CARD_CELL_STYLE,
      ...place,
      ...treeCardStyle(level),
      ...(typeof attrs.style === "object" ? attrs.style : undefined),
    },
  };
}

/** One row's card: what it says, and what its element carries. */
function cardBody<TRow>(
  list: CardList<TRow>,
  entry: BodyRow<TRow>,
  startsLine: boolean
): CardBody<TRow> {
  const summary = entry.summary === true;
  const fields = cardFields(list, entry);
  const context: MobileCardContext<TRow> = {
    $implicit: entry.row,
    row: entry.row,
    index: entry.index,
    fields,
    selected: !summary && (list.selection?.isSelected(entry.id) ?? false),
    expanded:
      !summary && (list.detail?.expansion.isExpanded(entry.id) ?? false),
  };
  const content = resolveRenderer(summary ? undefined : list.render, context);
  // A labelled column is never promoted to the title.
  const title =
    summary || content ? undefined : fields.find((field) => !field.label);
  return {
    attrs: cardBodyAttrs(
      entry,
      list.className,
      linePlace(context.expanded, startsLine)
    ),
    context,
    content,
    title,
    fields: title ? fields.filter((field) => field !== title) : fields,
  };
}

/** Shared AdaptMobileCards signals; adapters supply native templates and controls. @public */
@Directive({})
export abstract class AdaptMobileCardsModel<
  TRow,
> extends AdaptTableSurface<TRow> {
  protected readonly reorderButtonsSlot = ROW_REORDER_BUTTONS;
  protected readonly editableCellSlot = EDITABLE_CELL;
  protected readonly rowEditActionsSlot = ROW_EDIT_ACTIONS;
  protected readonly groupHeaderCardSlot = GROUP_HEADER_CARD;
  protected readonly extraParts = EXTRA_ROW_PARTS;
  protected readonly expandToggleSlot = EXPAND_TOGGLE;
  protected readonly treeToggleSlot = TREE_TOGGLE;
  protected readonly treeCards = computed(() => {
    const view = this.view();
    const tree = view.tree?.();
    const cards = new Map<
      string,
      {
        readonly toggle: TreeToggleProps<unknown>;
        readonly indent: string | null;
      }
    >();
    if (!tree) return cards;
    const labels = view.table.labels();
    const classes = view.classNames();
    for (const entry of tree.entries) {
      cards.set(entry.key, {
        // Slot props erase the row type: core types every slot's row as
        // `never`.
        toggle: {
          entry,
          labels,
          onToggle: tree.expansion.toggle,
          toggleClassName: classes.treeToggle,
          spacerClassName: classes.treeSpacer,
        },
        indent: treeCardStyle(entry.level).marginInlineStart ?? null,
      });
    }
    return cards;
  });
  private buttonsPropsCache = new Map<string, RowReorderButtonsProps<TRow>>();
  private buttonsPropsToken = "";
  private buttonsPropsLabels: TableLabels | undefined;
  private buttonsPropsClasses: DataTableClassNames | undefined;
  /**
   * Static: the template sits at the top of the structure's view, so it
   * resolves once before the first check. A signal query over that view is
   * dirtied by every card view the list inserts, which made the card bodies
   * rebuild every card once per card.
   */
  @ViewChild("fieldValue", { static: true })
  private readonly fieldValue: TemplateRef<CellContext<TRow>> | undefined;
  protected readonly cardBodies = computed(() => {
    const view = this.view();
    const list: CardList<TRow> = {
      table: view.table,
      columns: view.table.columns(),
      value: this.fieldValue,
      render: view.renderCard(),
      className: view.classNames().card,
      selection: view.selection?.state(),
      detail: view.rowDetail?.(),
    };
    const cards = new Map<string, CardBody<TRow>>();
    const lines = new CardLines();
    for (const slot of view.body()) {
      if (slot.kind === "row") {
        const entry = slot.wiring;
        const startsLine = lines.passCard(
          entry.summary === true || entry.rowPinSide !== undefined
        );
        cards.set(slot.key, cardBody(list, entry, startsLine));
      } else if (slot.kind !== "virtualPad") {
        lines.passOther();
      }
    }
    return cards;
  });
  /** The window's measure callback, the same one while the lines stay. */
  private readonly lineMeasure = computed(
    () => this.view().virtualization().measureElement
  );
  private readonly lineMarks = new WeakMap<object, Map<string, Attrs>>();
  /**
   * What a group heading's or an extra row's element carries in a list
   * windowed by lines: the line it is, and the callback that measures it.
   */
  protected lineAttrs(key: string): Attrs {
    const measure = this.lineMeasure();
    if (!measure) return NO_LINE;
    let marks = this.lineMarks.get(measure);
    if (!marks) {
      marks = new Map();
      this.lineMarks.set(measure, marks);
    }
    let attrs = marks.get(key);
    if (attrs === undefined) {
      const mark = readWindowMath()?.cardLineMark(measure, key);
      attrs =
        mark?.line === undefined
          ? NO_LINE
          : { [CARD_LINE_ATTRIBUTE]: mark.line, ref: mark.measure };
      marks.set(key, attrs);
    }
    return attrs;
  }
  /**
   * Whether the host lays the list out itself. A kit with no look of its own
   * says so, and a list with the host's `cards` class then gets no grid.
   */
  protected hostOwnsList(): boolean {
    return false;
  }
  protected readonly listStyle = computed(() => {
    const maxHeight = this.maxHeight();
    if (typeof maxHeight === "string") {
      return { maxHeight, overflowY: "auto" };
    }
    const style = mobileCardListStyle(maxHeight);
    return style
      ? { maxHeight: `${String(style.maxHeight)}px`, overflowY: "auto" }
      : null;
  });
  protected readonly listAttrs = computed((): Attrs => ({
    ...this.view().table.tableAttrs(),
    role: undefined,
    "aria-rowcount": undefined,
    "aria-colcount": undefined,
    tabIndex: this.maxHeight() == null ? undefined : 0,
    "data-adapttable-part": "cards",
    class: this.view().classNames().cards,
    // A grid of equal cards, as many to a line as the list is wide; a tree
    // draws one, because its indent shows the hierarchy.
    style: {
      ...(this.hostOwnsList() && this.view().classNames().cards
        ? undefined
        : cardListStyle(this.view().tree?.() !== undefined)),
      ...this.listStyle(),
    },
  }));
  protected caption(column: ColumnDef<TRow>): string | undefined {
    return resolveMobileLabel(column);
  }
  protected rowId(row: TRow): string {
    return this.rowKey()(row);
  }
  protected reorderButtonsProps(
    reorder: RowReorderState<TRow>,
    row: TRow,
    localIndex: number
  ): RowReorderButtonsProps<unknown> {
    const view = this.view();
    const windowStart = view.table.windowStart();
    const rowCount = view.table.source().rows.length;
    const labels = view.table.labels();
    const classes = view.classNames();
    const token = [
      reorder.lifted?.rowId ?? "",
      String(reorder.overIndex ?? ""),
      reorder.overPosition ?? "",
      String(reorder.hostConfirmPending),
      reorder.announcement,
      String(windowStart),
      String(rowCount),
      reorder.pendingMove ? "1" : "0",
    ].join("|");
    if (
      token !== this.buttonsPropsToken ||
      labels !== this.buttonsPropsLabels ||
      classes !== this.buttonsPropsClasses
    ) {
      this.buttonsPropsCache = new Map();
      this.buttonsPropsToken = token;
      this.buttonsPropsLabels = labels;
      this.buttonsPropsClasses = classes;
    }
    const key = `${this.rowId(row)}:${String(localIndex)}`;
    const cached = readRecent(this.buttonsPropsCache, key);
    if (cached?.reorder === reorder && cached.row === row) {
      return cached;
    }
    const props: RowReorderButtonsProps<TRow> = {
      reorder,
      labels,
      localIndex,
      row,
      windowStart,
      rowCount,
      className: classes.rowReorderButtons,
      upClassName: classes.rowReorderUp,
      downClassName: classes.rowReorderDown,
    };
    keepRecent(this.buttonsPropsCache, key, props, recentLimit(rowCount));
    return props;
  }
}
