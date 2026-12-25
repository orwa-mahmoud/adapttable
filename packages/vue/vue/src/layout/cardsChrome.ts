/** The phone cards' markup. Every interactive control is an adapter slot. */
import {
  CARD_CELL_STYLE,
  cardListStyle,
  EXTRA_ROW_PARTS,
  FULL_LINE_STYLE,
} from "@adapttable/core/binding";
import { Fragment, h, type VNode, type VNodeChild } from "vue";

import { type Attrs, mergeVueAttrs } from "../attrs";
import { withProps } from "../functionalProps";
import { selectionCheckboxControl } from "../selection/checkboxControl";
import { tableRowView } from "./rowView";
import {
  cellContent,
  control,
  NO_CLASS_NAMES,
  type TableChromeClassNames,
  type TableChromeSlots,
} from "./tableChrome";
import type {
  MobileCardsModel,
  TableBodySlot,
  TableCellModel,
  TableRowModel,
} from "./tableModels";
import { MobileSummaryChrome } from "./tableSummaryChrome";

/**
 * The regions of one card, built; a kit's card places them in its own card
 * component.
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

/**
 * The rows as a list of cards.
 *
 * `card` is the kit's own card around a row's regions. Without it the list
 * draws a plain `article`: a line with the select control, the title and the
 * detail toggle, the fields, a line with reordering and the row's actions,
 * and the detail.
 *
 * @public
 */
export const MobileCardsChrome = /* @__PURE__ */ withProps(
  function MobileCardsChrome<TRow>(props: {
    readonly model: MobileCardsModel<TRow>;
    readonly slots: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
    readonly card?: <TCard>(regions: CardRegions<TCard>) => VNodeChild;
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
    const label = (cell: TableCellModel<TRow>): string =>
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
    const drawCard = props.card ?? plainCard;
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
  ["model", "slots", "classNames", "card"]
);
