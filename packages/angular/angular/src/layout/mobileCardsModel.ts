import {
  type Attrs,
  type CellContext,
  type ColumnDef,
  type DataTableClassNames,
  type MobileCardContext,
  type MobileCardField,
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
import { type TreeToggleProps } from "../tree/treeToggle";
import { AdaptTableSurface } from "./tableSurface";
import { readWindowMath } from "./windowMathSlot";

/** What a slot's element carries when the list is not windowed by lines. */
const NO_LINE: Attrs = {};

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
    const value = this.fieldValue;
    const columns = view.table.columns();
    const classes = view.classNames();
    const render = view.renderCard();
    const selection = view.selection?.state();
    const detail = view.rowDetail?.();
    const cards = new Map<
      string,
      {
        readonly attrs: Attrs;
        readonly context: MobileCardContext<TRow>;
        readonly content: ReturnType<
          typeof resolveRenderer<MobileCardContext<TRow>>
        >;
        /**
         * The row's title: its first field without a label. Absent for a
         * pinned total and for a card the host draws itself.
         */
        readonly title: MobileCardField<TRow> | undefined;
        /** The fields without the title. */
        readonly fields: readonly MobileCardField<TRow>[];
      }
    >();
    // The first card after the pinned ones begins a line of the list, and so
    // does the first one pinned below, windowed or not: the list does not
    // shift when a spacer arrives between them.
    let pinnedAbove = false;
    let scrolled = false;
    let below = false;
    for (const slot of view.body()) {
      if (slot.kind !== "row") {
        if (slot.kind !== "virtualPad") scrolled = true;
        continue;
      }
      const entry = slot.wiring;
      const summary = entry.summary === true;
      const pinned = summary || entry.rowPinSide !== undefined;
      const startsLine = pinned ? scrolled && !below : pinnedAbove && !scrolled;
      if (pinned && !scrolled) pinnedAbove = true;
      if (pinned && scrolled) below = true;
      if (!pinned) scrolled = true;
      const fields: readonly MobileCardField<TRow>[] = value
        ? columns.map((column) => ({
            column,
            label: resolveMobileLabel(column),
            value,
            context: {
              $implicit: entry.row,
              row: entry.row,
              rowIndex: entry.index,
              column,
              value: view.table.cellValue(column, entry.row),
              summary,
            },
          }))
        : [];
      const context: MobileCardContext<TRow> = {
        $implicit: entry.row,
        row: entry.row,
        index: entry.index,
        fields,
        selected: !summary && (selection?.isSelected(entry.id) ?? false),
        expanded: !summary && (detail?.expansion.isExpanded(entry.id) ?? false),
      };
      const attrs = entry.cardAttrs;
      const content = resolveRenderer(summary ? undefined : render, context);
      // A labelled column is never promoted to the title.
      const title =
        summary || content ? undefined : fields.find((field) => !field.label);
      // An open card takes a whole line: a detail often holds a table.
      let place: Readonly<Record<string, string>> | undefined;
      if (context.expanded) place = FULL_LINE_STYLE;
      else if (startsLine) place = LINE_START_STYLE;
      cards.set(slot.key, {
        attrs: {
          ...attrs,
          class:
            [classes.card, attrs.class].filter(Boolean).join(" ") || undefined,
          style: {
            ...CARD_CELL_STYLE,
            ...place,
            ...treeCardStyle(summary ? 0 : (entry.treeEntry?.level ?? 0)),
            ...(typeof attrs.style === "object" && attrs.style !== null
              ? attrs.style
              : {}),
          },
        },
        context,
        content,
        title,
        fields: title ? fields.filter((field) => field !== title) : fields,
      });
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
      margin: 0,
      padding: 0,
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
    const cached = this.buttonsPropsCache.get(key);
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
    this.buttonsPropsCache.set(key, props);
    return props;
  }
}
