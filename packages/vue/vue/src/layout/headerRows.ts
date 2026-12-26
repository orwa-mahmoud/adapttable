/** The rows of a table's header: one flat row, or what a feature draws in its place. */
import type { ColumnGroupToggleProps } from "@adapttable/core/binding";
import type { VNode, VNodeChild } from "vue";

import { type Attrs, mergeVueAttrs } from "../attrs";
import type { TableChromeClassNames } from "./tableChrome";
import type { DesktopTableModel } from "./tableModels";

/**
 * What a kit draws a header with: its own row and cell, and the cells of the
 * header it has already built.
 *
 * @public
 */
export interface HeaderRowParts<TRow> {
  /** The table's model. */
  readonly model: DesktopTableModel<TRow>;
  /** The host's class names. */
  readonly classNames: TableChromeClassNames;
  /** The header cells ahead of the columns, as tall as the rows they span. */
  readonly leading: (rowspan: number) => readonly VNodeChild[];
  /** The header cells after the columns, as tall as the rows they span. */
  readonly trailing: (rowspan: number) => readonly VNodeChild[];
  /** One column's header, with attributes of the row it stands in. */
  readonly column: (key: string, attrs?: Attrs) => VNodeChild;
  /** The kit's header row or header cell. */
  readonly draw: (
    tag: "tr" | "th",
    attrs: Attrs,
    content: () => VNodeChild[]
  ) => VNode;
}

/**
 * Draws the headers over groups of columns, and nothing for a table without
 * any.
 */
export type HeaderGroupsDraw = <TRow>(
  parts: HeaderRowParts<TRow>
) => VNode[] | undefined;

/** The control that closes and opens a column group. */
export type ColumnGroupToggleDraw = (
  props: ColumnGroupToggleProps
) => VNodeChild;

/** What the column-group features bring to a table's header. */
export interface HeaderDrawing {
  /** Draws the headers over groups of columns. */
  readonly headerGroups?: HeaderGroupsDraw;
  /** Draws a column group's toggle. */
  readonly columnGroupToggle?: ColumnGroupToggleDraw;
}

/**
 * What the features brought to a header, carried on the table's model beside
 * what a kit reads there.
 *
 * @param model - The table's model.
 */
export const headerDrawingOf = <TRow>(
  model: DesktopTableModel<TRow>
): HeaderDrawing => model as DesktopTableModel<TRow> & HeaderDrawing;

/**
 * The rows of a table's header, in a kit's own elements.
 *
 * @param parts - What the kit draws with.
 *
 * @public
 */
export function tableHeaderRows<TRow>(parts: HeaderRowParts<TRow>): VNode[] {
  const { model, classNames, leading, trailing, column, draw } = parts;
  return (
    headerDrawingOf(model).headerGroups?.(parts) ?? [
      draw(
        "tr",
        mergeVueAttrs(model.headerRowAttrs, {
          class: classNames.tr,
          "data-adapttable-part": "header-row",
        }),
        () => [
          ...leading(1),
          ...model.headers.map((header) => column(header.key)),
          ...trailing(1),
        ]
      ),
    ]
  );
}
