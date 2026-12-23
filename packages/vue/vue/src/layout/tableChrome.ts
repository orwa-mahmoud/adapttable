/** Structural table markup. Every interactive control is an adapter slot. */
import {
  CARD_CELL_STYLE,
  cardListStyle,
  columnGroupHeaderCaption,
  type ColumnGroupToggleProps,
  EXTRA_ROW_PARTS,
  extraUncoveredColSpans,
  FULL_LINE_STYLE,
  groupedHeaderAlign,
  type HeaderGroupCell,
} from "@adapttable/core/binding";
import {
  Comment,
  type ComponentPublicInstance,
  Fragment,
  h,
  isVNode,
  Text,
  type VNode,
  type VNodeChild,
} from "vue";

import { type Attrs, mergeVueAttrs } from "../attrs";
import {
  columnGroupCaption,
  type CellContext,
  type FooterContext,
  type HeaderContext,
  renderCell,
  renderContent,
  renderHeader,
} from "../columnDef";
import { withProps } from "../functionalProps";
import type { GroupRowChromeProps } from "../grouping/groupRowChrome";
import {
  type SelectionCheckboxAttrs,
  type SelectionCheckboxControl,
  selectionCheckboxControl,
} from "../selection/checkboxControl";
import type { DataTableSlots } from "../tableAdapterContracts";
import type { TableRail } from "../useDataTable";
import type { RowActionControl } from "./modelChannels";
import { desktopRowContext, tableRowView } from "./rowView";
import {
  type DesktopTableModel,
  dropEdgeCellAttrs,
  type MobileCardsModel,
  railCellAttrs,
  type TableBodySlot,
  type TableCellModel,
  type TableRowModel,
} from "./tableModels";
import {
  MobileSummaryChrome,
  TableSummaryChrome,
  type TableSummaryClassNames,
} from "./tableSummaryChrome";
export interface TableChromeClassNames extends TableSummaryClassNames {
  readonly groupCell?: string;
  readonly groupCard?: string;
  readonly groupSelect?: string;
  readonly groupFooterRow?: string;
  readonly groupFooterCell?: string;
  readonly groupMoreRow?: string;
  readonly groupMoreCell?: string;
  readonly expandButton?: string;
  readonly expandHeader?: string;
  readonly expandCell?: string;

  readonly columnMenu?: string;
  readonly columnMenuButton?: string;
  readonly columnMenuPanel?: string;
  readonly columnMenuHeader?: string;
  readonly columnMenuTitle?: string;
  readonly columnMenuSearch?: string;
  readonly columnMenuBulk?: string;
  readonly columnMenuBulkButton?: string;
  readonly columnMenuItem?: string;
  readonly columnMenuGrip?: string;
  readonly columnMenuVisibility?: string;
  readonly columnMenuLabel?: string;
  readonly columnMenuPin?: string;
  readonly columnMenuMore?: string;
  readonly columnMenuSubmenu?: string;
  readonly columnMenuAction?: string;
  readonly columnMenuChoice?: string;
  readonly columnMenuChoiceLabel?: string;
  readonly columnMenuChoiceSelect?: string;
  readonly columnMenuSeparator?: string;
  readonly columnMenuAutoSize?: string;
  readonly columnMenuReset?: string;
  readonly columnRenameForm?: string;
  readonly columnRenameLabel?: string;
  readonly columnRenameInput?: string;
  readonly columnRenameError?: string;
  readonly columnRenameSave?: string;
  readonly columnRenameCancel?: string;
  readonly columnRenameAnnouncer?: string;
  readonly headerRenameButton?: string;
  readonly headerRenameForm?: string;
  readonly headerRenameLabel?: string;
  readonly headerRenameInput?: string;
  readonly headerRenameError?: string;
  readonly headerRenameSave?: string;
  readonly headerRenameCancel?: string;
  readonly headerRenameAnnouncer?: string;

  readonly table?: string;
  readonly thead?: string;
  readonly tbody?: string;
  readonly tr?: string;
  readonly th?: string;
  readonly td?: string;
  readonly headerCaptionControl?: string;
  readonly sortButton?: string;
  readonly sortIndex?: string;
  readonly headerActions?: string;
  readonly selectionHeader?: string;
  readonly selectionCell?: string;
  readonly selectionCheckbox?: string;
  readonly columnGroup?: string;
  readonly columnGroupToggle?: string;
  readonly resizeHandle?: string;
  readonly columnSelect?: string;
  readonly fillHandle?: string;
  readonly filterHeaderInput?: string;
  readonly filterHeaderTrigger?: string;
  readonly actionsHeader?: string;
  readonly actionsCell?: string;
  readonly reorderHeader?: string;
  readonly reorderCell?: string;
  readonly virtualSpacer?: string;
  readonly cardActions?: string;
  readonly groupRow?: string;
  readonly groupLabel?: string;
  readonly groupToggle?: string;
  readonly groupCount?: string;
  readonly groupAggregate?: string;
  readonly groupMore?: string;
  readonly groupCheckbox?: string;
  readonly treeCell?: string;
  readonly treeToggle?: string;
  readonly treeSpacer?: string;
  readonly expandToggle?: string;
  readonly detailRow?: string;
  readonly detailCell?: string;
  readonly cardDetail?: string;
  readonly cards?: string;
  readonly card?: string;
  readonly cardFields?: string;
  readonly cardRow?: string;
  readonly cardLabel?: string;
  readonly cardValue?: string;
}
export interface SortButtonProps<TRow> {
  readonly attrs: Attrs;
  readonly context: HeaderContext<TRow>;
  readonly content: VNodeChild;
}
export interface SelectionCheckboxProps extends SelectionCheckboxControl {
  readonly header: boolean;
}
/**
 * The regions of one card, built; a kit's `Card` slot places them in its own
 * card component.
 *
 * @public
 */
export interface CardRegions<TRow> {
  /**
   * For the kit's card element: the part, the row's state and position, its
   * key, its ref and its place in the list.
   */
  readonly attrs: Attrs;
  /** The row the card shows. */
  readonly row: TRow;
  /** Whether the row is selected. */
  readonly selected: boolean;
  /** Whether the row's detail is open. */
  readonly expanded: boolean;
  /** The select control, while rows can be selected. */
  readonly select: VNodeChild;
  /** The detail toggle, while rows have a detail. */
  readonly expand: VNodeChild;
  /**
   * The row's title: its first field without a label, in the same parts as
   * any field. Absent when no column is unlabelled, and for a card the host
   * draws itself.
   */
  readonly title: VNodeChild;
  /** The other fields, labelled, or the host's own card. */
  readonly fields: VNodeChild;
  /** Move-up and move-down, while rows can be reordered. */
  readonly reorder: VNodeChild;
  /** The row's edit and row actions, in their part. */
  readonly actions: VNodeChild;
  /** The row's detail, in its part, while open. */
  readonly detail: VNodeChild;
}
export interface TableChromeSlots<TRow> {
  readonly card?: NonNullable<DataTableSlots<TRow>["card"]>;
  /**
   * The kit's own card around a row's regions. Without it the list draws a
   * plain `article`: a line with the select control, the title and the detail
   * toggle, the fields, a line with reordering and the row's actions, and the
   * detail.
   */
  readonly Card?: (regions: CardRegions<TRow>) => VNodeChild;
  readonly SortButton: (props: SortButtonProps<TRow>) => VNodeChild;
  readonly SelectionCheckbox: (props: SelectionCheckboxProps) => VNodeChild;
  readonly RowActions?: (props: {
    readonly row: TRow;
    readonly controls: readonly RowActionControl<TRow>[];
    readonly mobile: boolean;
  }) => VNodeChild;
  readonly ColumnGroupToggle?: (props: ColumnGroupToggleProps) => VNodeChild;
  readonly ResizeHandle?: (props: { readonly attrs: Attrs }) => VNodeChild;
  readonly TreeToggle?: (props: {
    readonly attrs: Attrs;
    readonly expanded: boolean;
    readonly loading: boolean;
  }) => VNodeChild;
  readonly RowDetailToggle?: (props: {
    readonly attrs: Attrs;
    readonly expanded: boolean;
  }) => VNodeChild;
  readonly GroupRow?: (props: {
    readonly slot: Extract<TableBodySlot<TRow>, { kind: "group" }>;
    readonly classNames?: NonNullable<GroupRowChromeProps<TRow>["classNames"]>;
    readonly columnCount: number;
    readonly mobile: boolean;
  }) => VNodeChild;
  readonly cell?: (context: CellContext<TRow>) => VNodeChild;
  readonly header?: (context: HeaderContext<TRow>) => VNodeChild;
  readonly headerActions?: (context: HeaderContext<TRow>) => VNodeChild;
  readonly footer?: (context: FooterContext<TRow>) => VNodeChild;
}
function control<TProps>(
  slot: ((props: TProps) => VNodeChild) | undefined,
  props: TProps,
  name: string
): VNodeChild {
  if (!slot)
    throw new Error(
      `AdaptTable: required adapter control slot "${name}" is missing.`
    );
  return slot(props);
}
function cellContent<TRow>(
  cell: TableCellModel<TRow>,
  row: TableRowModel<TRow>,
  slots: TableChromeSlots<TRow>,
  names: TableChromeClassNames,
  inlineDetail = false
): VNodeChild {
  const display = renderCell(cell.context, slots.cell);
  const rendered = cell.render ? cell.render(display) : display;
  const value = cell.addon
    ? h(Fragment, null, [rendered, cell.addon(names.fillHandle)])
    : rendered;
  const tree = cell.tree;
  const content = tree
    ? h("span", mergeVueAttrs(tree.attrs, { class: names.treeCell }), [
        tree.toggleAttrs
          ? control(
              slots.TreeToggle,
              {
                attrs: mergeVueAttrs(tree.toggleAttrs, {
                  class: names.treeToggle,
                }),
                expanded: tree.entry.expanded,
                loading: tree.entry.loading === true,
              },
              "TreeToggle"
            )
          : h("span", {
              "aria-hidden": "true",
              "data-adapttable-part": "tree-spacer",
              class: names.treeSpacer,
              style: { display: "inline-block", width: "1.5em", flexShrink: 0 },
            }),
        value,
      ])
    : value;
  return inlineDetail && row.detail && cell === row.cells[0]
    ? h(Fragment, null, [
        control(
          slots.RowDetailToggle,
          {
            attrs: mergeVueAttrs(row.detail.toggleAttrs, {
              class: [names.expandButton, names.expandToggle],
            }),
            expanded: row.detail.expanded,
          },
          "RowDetailToggle"
        ),
        content,
      ])
    : content;
}
function hasHeaderActionContent(content: VNodeChild): boolean {
  if (content == null || typeof content === "boolean") return false;
  if (Array.isArray(content)) return content.some(hasHeaderActionContent);
  if (isVNode(content)) {
    if (content.type === Comment) return false;
    if (content.type === Fragment || content.type === Text) {
      const children = content.children;
      return Array.isArray(children)
        ? children.some(hasHeaderActionContent)
        : typeof children === "string" && children.trim().length > 0;
    }
    return true;
  }
  return typeof content !== "string" || content.trim().length > 0;
}
/** The props made of a cell's attributes, by that attributes object. */
const CELL_PROPS = new WeakMap<
  Attrs,
  {
    readonly className: string | undefined;
    readonly props: Record<string, unknown>;
  }
>();
/**
 * A body cell's props: its own attributes under the kit's class, its part
 * and its key. The cells of a column share their attributes, so they share
 * this object too, and Vue has nothing to compare when a row is drawn again.
 * Never write to it.
 *
 * @param cell - The cell's model.
 * @param className - The kit's class for a body cell.
 * @param row - The row the cell is in, whose drop line it draws.
 *
 * @public
 */
export function tableCellProps<TRow>(
  cell: Pick<TableCellModel<TRow>, "key" | "attrs">,
  className?: string,
  row?: Pick<TableRowModel<TRow>, "attrs">
): Record<string, unknown> {
  return dropEdgeCellAttrs(row, cellProps(cell, className));
}
function cellProps<TRow>(
  cell: Pick<TableCellModel<TRow>, "key" | "attrs">,
  className: string | undefined
): Record<string, unknown> {
  const known = CELL_PROPS.get(cell.attrs);
  if (known && known.className === className && known.props.key === cell.key)
    return known.props;
  const props = {
    ...mergeVueAttrs(cell.attrs, {
      class: className,
      "data-adapttable-part": "cell",
    }),
    key: cell.key,
  };
  CELL_PROPS.set(cell.attrs, { className, props });
  return props;
}
/**
 * One empty set of class names, so a table drawn without any passes the same
 * object to its rows on every draw.
 *
 * @public
 */
export const NO_CLASS_NAMES: Readonly<Record<string, undefined>> =
  Object.freeze({});
export const DesktopTableChrome = /* @__PURE__ */ withProps(
  function DesktopTableChrome<TRow>(props: {
    readonly model: DesktopTableModel<TRow>;
    readonly slots: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
  }): VNodeChild {
    const { model, slots, classNames = NO_CLASS_NAMES } = props;
    const selection = (
      attrs: SelectionCheckboxAttrs,
      header: boolean
    ): VNodeChild =>
      control(
        slots.SelectionCheckbox,
        {
          ...selectionCheckboxControl(attrs),
          attrs: mergeVueAttrs(attrs, {
            class: classNames.selectionCheckbox,
            "data-adapttable-part": "checkbox",
          }),
          header,
        },
        "SelectionCheckbox"
      );
    const header = (key: string, extra: Attrs = {}): VNodeChild => {
      const leaf = model.headers.find((item) => item.key === key);
      if (!leaf) return null;
      const content = renderHeader(leaf.context, slots.header);
      const defaultContent = [
        content,
        leaf.context.sortIndex === undefined
          ? null
          : h(
              "span",
              {
                "data-adapttable-part": "sort-index",
                class: classNames.sortIndex,
              },
              String(leaf.context.sortIndex)
            ),
      ];
      const actions = leaf.column.headerActions
        ? renderContent(leaf.column.headerActions, leaf.context)
        : slots.headerActions?.(leaf.context);
      const caption =
        leaf.sortAttrs && !leaf.column.headerCell && !slots.header
          ? control(
              slots.SortButton,
              {
                attrs: mergeVueAttrs(leaf.sortAttrs, {
                  class: classNames.sortButton,
                  "data-adapttable-part": "sort-button",
                }),
                context: leaf.context,
                content: defaultContent,
              },
              "SortButton"
            )
          : content;
      const captionControl = h(
        "span",
        {
          "data-adapttable-part": "header-caption-control",
          class: classNames.headerCaptionControl,
        },
        [caption]
      );
      return h(
        "th",
        {
          ...mergeVueAttrs(leaf.attrs, {
            class: classNames.th,
            "data-adapttable-part": "header-cell",
          }),
          ...extra,
          key,
        },
        [
          leaf.rename
            ? leaf.rename(captionControl, { ...classNames })
            : captionControl,
          leaf.selection?.(classNames.columnSelect),
          leaf.filter?.(classNames.filterHeaderTrigger),
          !hasHeaderActionContent(actions)
            ? null
            : h(
                "span",
                {
                  "data-adapttable-part": "header-actions",
                  class: classNames.headerActions,
                },
                [actions]
              ),
          leaf.resizeAttrs
            ? control(
                slots.ResizeHandle,
                {
                  attrs: mergeVueAttrs(leaf.resizeAttrs, {
                    class: classNames.resizeHandle,
                    "data-adapttable-part": "resize-handle",
                  }),
                },
                "ResizeHandle"
              )
            : null,
        ]
      );
    };
    const columnSpacer = (
      tag: "th" | "td",
      side: "start" | "end",
      rowspan = 1
    ): VNodeChild =>
      model.columnSpacers
        ? h(tag, {
            "aria-hidden": "true",
            rowspan,
            "data-adapttable-part": `column-spacer-${side}`,
            style: {
              width: `${model.columnSpacers[side]}px`,
              minWidth: `${model.columnSpacers[side]}px`,
              padding: 0,
              border: 0,
            },
          })
        : null;
    const rail = (
      name: TableRail,
      header: boolean,
      attrs: Attrs,
      row?: TableRowModel<TRow>
    ) => railCellAttrs(model, name, header, attrs, row);
    const expandHeader = (rowspan = 1): VNodeChild =>
      model.expandLabel
        ? h(
            "th",
            rail("expand", true, {
              scope: "col",
              rowspan,
              "aria-label": model.expandLabel,
              "data-adapttable-part": "expand-header",
              class: [classNames.th, classNames.expandHeader],
              style: { width: "40px" },
            })
          )
        : null;
    const reorderHeader = (rowspan = 1): VNodeChild =>
      model.reorderLabel
        ? h(
            "th",
            rail("reorder", true, {
              scope: "col",
              rowspan,
              class: [classNames.th, classNames.reorderHeader],
              "data-adapttable-part": "reorder-header",
            }),
            model.reorderLabel
          )
        : null;
    const selectionHeader = (rowspan = 1): VNodeChild =>
      model.headerCheckboxAttrs
        ? h(
            "th",
            rail("selection", true, {
              scope: "col",
              class: classNames.selectionHeader,
              rowspan,
              "data-adapttable-part": "selection-header",
              style: {
                width: "1%",
                minWidth: "44px",
                whiteSpace: "nowrap",
                textAlign: "center",
              },
            }),
            [selection(model.headerCheckboxAttrs, true)]
          )
        : null;
    const actionsHeader = (rowspan = 1): VNodeChild =>
      model.actionsLabel
        ? h(
            "th",
            rail("actions", true, {
              scope: "col",
              role: "columnheader",
              rowspan,
              class: classNames.actionsHeader,
              "data-adapttable-part": "actions-header",
            }),
            model.actionsLabel
          )
        : null;
    const groupContent = (cell: HeaderGroupCell): VNodeChild[] => {
      const toggle = model.groupToggleProps(cell);
      const caption = columnGroupHeaderCaption(cell);
      return [
        columnGroupCaption(
          caption,
          toggle
            ? control(
                slots.ColumnGroupToggle,
                { ...toggle, className: classNames.columnGroupToggle },
                "ColumnGroupToggle"
              )
            : null
        ),
      ];
    };
    const headerRows = model.headerPlan?.length
      ? model.headerPlan.map((row, rowIndex) =>
          h(
            "tr",
            {
              ...mergeVueAttrs(model.headerRowAttrs, { class: classNames.tr }),
              "data-adapttable-part":
                rowIndex === model.headerPlan!.length - 1
                  ? "header-row"
                  : "header-group-row",
              key: rowIndex,
            },
            [
              rowIndex === 0 ? expandHeader(model.headerPlan?.length) : null,
              rowIndex === 0 ? reorderHeader(model.headerPlan?.length) : null,
              rowIndex === 0 ? selectionHeader(model.headerPlan?.length) : null,
              rowIndex === 0
                ? columnSpacer("th", "start", model.headerPlan?.length)
                : null,
              ...row.map((cell) =>
                cell.kind === "leaf"
                  ? header(cell.key, { rowspan: cell.rowSpan })
                  : h(
                      "th",
                      {
                        key: cell.key,
                        scope: "colgroup",
                        role: "columnheader",
                        colspan: cell.colSpan,
                        rowspan: cell.rowSpan,
                        class: classNames.columnGroup,
                        "data-adapttable-part": "header-group-cell",
                        style: {
                          textAlign: groupedHeaderAlign(cell.cell.align),
                        },
                      },
                      groupContent(cell.cell)
                    )
              ),
              rowIndex === 0
                ? columnSpacer("th", "end", model.headerPlan?.length)
                : null,
              rowIndex === 0 ? actionsHeader(model.headerPlan?.length) : null,
            ]
          )
        )
      : [
          h(
            "tr",
            mergeVueAttrs(model.headerRowAttrs, {
              class: classNames.tr,
              "data-adapttable-part": "header-row",
            }),
            [
              expandHeader(),
              reorderHeader(),
              selectionHeader(),
              columnSpacer("th", "start"),
              ...model.headers.map((leaf) => header(leaf.key)),
              columnSpacer("th", "end"),
              actionsHeader(),
            ]
          ),
        ];
    const actionContent = (row: TableRowModel<TRow>): VNodeChild[] => [
      row.editActions?.(),
      row.actionControls?.length
        ? control(
            slots.RowActions,
            { row: row.row, controls: row.actionControls, mobile: false },
            "RowActions"
          )
        : null,
    ];
    const rowContent = (row: TableRowModel<TRow>): VNode => {
      const data = h(
        "tr",
        { ...mergeVueAttrs(row.attrs, { class: classNames.tr }), key: row.key },
        [
          model.expandLabel
            ? h(
                "td",
                rail(
                  "expand",
                  false,
                  mergeVueAttrs(row.expandCellAttrs ?? {}, {
                    class: [classNames.td, classNames.expandCell],
                    "data-adapttable-part": "expand-cell",
                  }),
                  row
                ),
                [
                  row.detail
                    ? control(
                        slots.RowDetailToggle,
                        {
                          attrs: mergeVueAttrs(row.detail.toggleAttrs, {
                            class: [
                              classNames.expandButton,
                              classNames.expandToggle,
                            ],
                          }),
                          expanded: row.detail.expanded,
                        },
                        "RowDetailToggle"
                      )
                    : null,
                ]
              )
            : null,
          model.reorderLabel
            ? h(
                "td",
                rail(
                  "reorder",
                  false,
                  {
                    class: [classNames.td, classNames.reorderCell],
                    "data-adapttable-part": "reorder-cell",
                  },
                  row
                ),
                [row.reorder?.(false)]
              )
            : null,
          model.headerCheckboxAttrs
            ? h(
                "td",
                rail(
                  "selection",
                  false,
                  {
                    class: classNames.selectionCell,
                    "data-adapttable-part": "selection-cell",
                    style: {
                      width: "1%",
                      minWidth: "44px",
                      whiteSpace: "nowrap",
                      textAlign: "center",
                    },
                  },
                  row
                ),
                [row.checkboxAttrs ? selection(row.checkboxAttrs, false) : null]
              )
            : null,
          columnSpacer("td", "start"),
          ...row.cells.map((cell) =>
            h("td", tableCellProps(cell, classNames.td, row), [
              cellContent(cell, row, slots, classNames, !model.expandLabel),
            ])
          ),
          columnSpacer("td", "end"),
          model.actionsLabel
            ? h(
                "td",
                rail(
                  "actions",
                  false,
                  {
                    class: classNames.actionsCell,
                    "data-adapttable-part": "actions-cell",
                  },
                  row
                ),
                actionContent(row)
              )
            : null,
        ]
      );
      return h(Fragment, { key: row.key }, [
        data,
        row.detail?.expanded
          ? h(
              "tr",
              {
                "data-adapttable-part": "detail-row",
                ref: (node: Element | ComponentPublicInstance | null) =>
                  row.detail?.measure?.(node instanceof Element ? node : null),
                class: classNames.detailRow,
              },
              [
                h(
                  "td",
                  {
                    colspan: model.columnCount,
                    "data-adapttable-part": "detail-cell",
                    class: classNames.detailCell,
                  },
                  [row.detail.render()]
                ),
              ]
            )
          : null,
      ]);
    };
    // Each row in a component of its own: it redraws for its own changes.
    const rowModel = desktopRowContext(slots, model);
    const row = (wiring: TableRowModel<TRow>): VNode =>
      tableRowView(
        wiring,
        { model: rowModel, controls: slots, classNames },
        () => rowContent(wiring)
      );
    const bodySlot = (slot: TableBodySlot<TRow>): VNode => {
      if (slot.kind === "row") return row(slot.wiring);
      if (slot.kind === "group")
        return h(Fragment, { key: slot.key }, [
          control(
            slots.GroupRow,
            { slot, columnCount: model.columnCount, mobile: false, classNames },
            "GroupRow"
          ),
        ]);
      if (slot.kind === "virtualPad")
        return h(
          "tr",
          {
            key: slot.key,
            "aria-hidden": "true",
            class: classNames.virtualSpacer,
            "data-adapttable-part": "virtual-spacer",
          },
          [
            h("td", {
              colspan: slot.colSpan,
              style: {
                height: `${String(slot.height)}px`,
                padding: 0,
                border: 0,
              },
            }),
          ]
        );
      const parts = EXTRA_ROW_PARTS[slot.extraKind];
      const spans = extraUncoveredColSpans(slot.colSpan, slot.coveredSlots);
      return h(
        "tr",
        { ...slot.attrs, key: slot.key, "data-adapttable-part": parts.row },
        spans.map((span, index) =>
          h(
            "td",
            mergeVueAttrs(
              {
                key: index,
                colspan: span,
                style: slot.fillStyle,
                "data-adapttable-part": parts.cell,
              },
              {}
            ),
            index === 0 ? [slot.render?.()] : []
          )
        )
      );
    };
    return h(
      "table",
      mergeVueAttrs(model.attrs, {
        class: classNames.table,
        "data-adapttable-part": "table",
      }),
      [
        h(
          "thead",
          { class: classNames.thead, "data-adapttable-part": "thead" },
          headerRows
        ),
        h(
          "tbody",
          { class: classNames.tbody, "data-adapttable-part": "tbody" },
          model.bodySlots ? model.bodySlots.map(bodySlot) : model.rows.map(row)
        ),
        model.summary
          ? h(TableSummaryChrome<TRow>, {
              model: model.summary,
              footer: slots.footer,
              classNames,
              leading: [
                ...(model.expandLabel ? ["expand"] : []),
                ...(model.reorderLabel ? ["reorder"] : []),
                ...(model.headerCheckboxAttrs ? ["selection"] : []),
              ],
              trailing: model.actionsLabel ? ["actions"] : [],
              startSpacer: () => columnSpacer("td", "start"),
              endSpacer: () => columnSpacer("td", "end"),
            })
          : null,
      ]
    );
  },
  ["model", "slots", "classNames"]
);
/** A line of a plain card: its header, or its controls. */
const CARD_LINE = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "0.5rem",
};
/** The row's title takes the rest of the card's first line. */
const CARD_TITLE = { flex: "1 1 auto", minWidth: 0 };

/** The row's edit and actions sit together at the end of their line. */
const CARD_LINE_END = { ...CARD_LINE, marginInlineStart: "auto" };

/** The regions of a card in a plain `article`, for a kit without a card. */
function plainCard<TRow>(regions: CardRegions<TRow>): VNode {
  const { attrs, select, title, expand, fields } = regions;
  const { reorder, actions, detail } = regions;
  return h("article", attrs, [
    select || title || expand
      ? h("div", { style: CARD_LINE }, [
          select,
          h("div", { style: CARD_TITLE }, [title]),
          expand,
        ])
      : null,
    fields,
    reorder || actions
      ? h(Fragment, null, [
          h("hr"),
          h("div", { style: CARD_LINE }, [
            reorder,
            h("div", { style: CARD_LINE_END }, [actions]),
          ]),
        ])
      : null,
    detail,
  ]);
}

export const MobileCardsChrome = /* @__PURE__ */ withProps(
  function MobileCardsChrome<TRow>(props: {
    readonly model: MobileCardsModel<TRow>;
    readonly slots: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
  }): VNodeChild {
    const { model, slots, classNames = NO_CLASS_NAMES } = props;
    const select = (row: TableRowModel<TRow>): VNodeChild =>
      row.checkboxAttrs
        ? control(
            slots.SelectionCheckbox,
            {
              ...selectionCheckboxControl(row.checkboxAttrs),
              attrs: mergeVueAttrs(row.checkboxAttrs, {
                class: classNames.selectionCheckbox,
                "data-adapttable-part": "checkbox",
              }),
              header: false,
            },
            "SelectionCheckbox"
          )
        : null;
    const label = (cell: TableCellModel<TRow>): VNodeChild =>
      cell.context.column.mobileLabel ?? cell.context.column.header ?? cell.key;
    const hostCard = (row: TableRowModel<TRow>): VNodeChild =>
      slots.card?.({
        row: row.row,
        index: row.index,
        selected: row.checkboxAttrs?.checked === true,
        expanded: row.detail?.expanded === true,
        fields: row.cells.map((cell) => ({
          column: cell.context.column,
          label: label(cell),
          value: cellContent(cell, row, slots, classNames),
        })),
      });
    const fields = (
      row: TableRowModel<TRow>,
      cells: readonly TableCellModel<TRow>[]
    ): VNode =>
      h(
        "dl",
        {
          class: classNames.cardFields,
        },
        cells.map((cell) =>
          h(
            "div",
            {
              key: cell.key,
              class: classNames.cardRow,
              "data-adapttable-part": "card-row",
            },
            [
              h(
                "dt",
                {
                  key: `${cell.key}-label`,
                  class: classNames.cardLabel,
                  "data-adapttable-part": "card-label",
                },
                label(cell)
              ),
              h(
                "dd",
                {
                  ...mergeVueAttrs(cell.attrs, {
                    class: classNames.cardValue,
                  }),
                  key: cell.key,
                  "data-adapttable-part": "card-value",
                },
                [cellContent(cell, row, slots, classNames)]
              ),
            ]
          )
        )
      );
    const detail = (row: TableRowModel<TRow>): VNodeChild =>
      row.detail?.expanded
        ? h(
            "div",
            {
              "data-adapttable-part": "card-detail",
              class: classNames.cardDetail,
            },
            [row.detail.render()]
          )
        : null;
    const actions = (row: TableRowModel<TRow>): VNodeChild =>
      row.actionControls || row.editActions
        ? h(
            "div",
            {
              class: classNames.cardActions,
              "data-adapttable-part": "card-actions",
            },
            [
              row.editActions?.(),
              row.actionControls?.length
                ? control(
                    slots.RowActions,
                    {
                      row: row.row,
                      controls: row.actionControls,
                      mobile: true,
                    },
                    "RowActions"
                  )
                : null,
            ]
          )
        : null;
    // The card's own attributes: an open card takes a whole line of the
    // list, because a detail often holds a table.
    const cardAttrs = (
      row: TableRowModel<TRow>,
      place: Attrs | undefined
    ): Record<string, unknown> => ({
      ...mergeVueAttrs(row.attrs, {
        ...place,
        class: classNames.card,
        style: {
          ...CARD_CELL_STYLE,
          ...(place?.style as object | undefined),
          ...(row.detail?.expanded ? FULL_LINE_STYLE : undefined),
        },
      }),
      key: row.key,
    });
    // The regions are built here and the kit's card places them. The title is
    // the first field without a label; a labelled column is never promoted.
    // The detail toggle is a region of its own, not part of a field.
    const drawCard = slots.Card ?? plainCard;
    const card = (
      row: TableRowModel<TRow>,
      place: Attrs | undefined
    ): VNodeChild => {
      const titleCell = slots.card
        ? undefined
        : row.cells.find((cell) => cell.context.column.mobileLabel === "");
      return drawCard({
        attrs: cardAttrs(row, place),
        row: row.row,
        selected: row.checkboxAttrs?.checked === true,
        expanded: row.detail?.expanded === true,
        select: select(row),
        expand: row.detail
          ? control(
              slots.RowDetailToggle,
              {
                attrs: mergeVueAttrs(row.detail.toggleAttrs, {
                  class: [classNames.expandButton, classNames.expandToggle],
                }),
                expanded: row.detail.expanded,
              },
              "RowDetailToggle"
            )
          : null,
        title: titleCell
          ? h(
              "div",
              {
                class: classNames.cardRow,
                "data-adapttable-part": "card-row",
              },
              [
                h(
                  "div",
                  {
                    ...mergeVueAttrs(titleCell.attrs, {
                      class: classNames.cardValue,
                    }),
                    "data-adapttable-part": "card-value",
                  },
                  [cellContent(titleCell, row, slots, classNames)]
                ),
              ]
            )
          : null,
        fields: slots.card
          ? hostCard(row)
          : fields(
              row,
              row.cells.filter((cell) => cell !== titleCell)
            ),
        reorder: row.reorder?.(true),
        actions: actions(row),
        detail: detail(row),
      });
    };
    // Each card in a component of its own: it redraws for its own changes. It
    // reads nothing from the model.
    const cardView = (row: TableRowModel<TRow>, place?: Attrs): VNode =>
      tableRowView(
        row,
        { model: slots, controls: slots, classNames, place },
        () => card(row, place)
      );
    const bodySlot = (slot: TableBodySlot<TRow>): VNodeChild => {
      // A row slot's own attributes say where its card sits in the list.
      if (slot.kind === "row") return cardView(slot.wiring, slot.attrs);
      // What is not a card takes a whole line of the list.
      if (slot.kind === "group")
        return h(Fragment, { key: slot.key }, [
          control(
            slots.GroupRow,
            {
              slot: {
                ...slot,
                attrs: mergeVueAttrs(slot.attrs ?? {}, {
                  style: FULL_LINE_STYLE,
                }),
              },
              columnCount: 1,
              mobile: true,
              classNames,
            },
            "GroupRow"
          ),
        ]);
      if (slot.kind === "virtualPad")
        return h("div", {
          key: slot.key,
          "aria-hidden": "true",
          class: classNames.virtualSpacer,
          style: { height: `${String(slot.height)}px`, ...FULL_LINE_STYLE },
          "data-adapttable-part": "virtual-spacer",
        });
      const parts = EXTRA_ROW_PARTS[slot.extraKind];
      return h(
        "div",
        mergeVueAttrs(
          {
            ...slot.attrs,
            key: slot.key,
            role: "listitem",
            style: { ...slot.fillStyle, ...FULL_LINE_STYLE },
            "data-adapttable-part": parts.row,
          },
          {}
        ),
        [h("div", { "data-adapttable-part": parts.cell }, [slot.render?.()])]
      );
    };
    // The list is a grid of equal cards. A list with the host's own class is
    // the host's to lay out.
    const list = classNames.cards
      ? model.attrs
      : mergeVueAttrs(model.attrs, {
          style: cardListStyle(model.oneCardPerLine === true),
        });
    return h("div", mergeVueAttrs(list, { class: classNames.cards }), [
      ...(model.bodySlots
        ? model.bodySlots.map(bodySlot)
        : model.rows.map((row) => cardView(row))),
      model.summary
        ? h(MobileSummaryChrome<TRow>, {
            model: model.summary,
            footer: slots.footer,
            classNames,
            style: FULL_LINE_STYLE,
          })
        : null,
    ]);
  },
  ["model", "slots", "classNames"]
);
