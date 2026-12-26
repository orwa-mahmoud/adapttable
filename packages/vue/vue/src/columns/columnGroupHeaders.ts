/**
 * The headers over groups of columns, in every kit's own elements. They come
 * with `columnGroups()` and `collapsibleColumnGroups()`, which plan the rows
 * they stand in.
 */
import {
  columnGroupHeaderCaption,
  type ColumnGroupToggleProps,
  devWarn,
  groupedHeaderAlign,
  type HtmlGroupedHeaderCell,
} from "@adapttable/core/binding";
import { h, type VNode } from "vue";

import { mergeVueAttrs } from "../attrs";
import { columnGroupCaption } from "../columnDef";
import { headerDrawingOf, type HeaderRowParts } from "../layout/headerRows";
import { COLLAPSIBLE_GROUPS_WITHOUT_FEATURE } from "../useDataTable";
import { ColumnGroupToggleChrome } from "./columnGroupToggle";

/**
 * The header rows of a table with column groups, one row for each level.
 *
 * @param parts - What the kit draws a header with.
 * @returns The rows, or nothing for a table that plans none.
 *
 * @public
 */
export function columnGroupHeaders<TRow>(
  parts: HeaderRowParts<TRow>
): VNode[] | undefined {
  const { model, classNames, leading, trailing, column, draw } = parts;
  const plan = model.headerPlan;
  const { columnGroupToggle } = headerDrawingOf(model);
  if (!plan?.length) return undefined;
  const group = (
    item: Exclude<HtmlGroupedHeaderCell, { readonly kind: "leaf" }>
  ): VNode => {
    const toggle = model.groupToggleProps(item.cell);
    if (toggle && !columnGroupToggle)
      devWarn(COLLAPSIBLE_GROUPS_WITHOUT_FEATURE);
    return draw(
      "th",
      {
        key: item.key,
        scope: "colgroup",
        role: "columnheader",
        colspan: item.colSpan,
        rowspan: item.rowSpan,
        "data-adapttable-part": "header-group-cell",
        style: { textAlign: groupedHeaderAlign(item.cell.align) },
        class: classNames.columnGroup,
      },
      () => [
        columnGroupCaption(
          columnGroupHeaderCaption(item.cell),
          toggle &&
            columnGroupToggle?.({
              ...toggle,
              className: classNames.columnGroupToggle,
            })
        ),
      ]
    );
  };
  return plan.map((row, index) =>
    draw(
      "tr",
      {
        ...mergeVueAttrs(model.headerRowAttrs, { class: classNames.tr }),
        key: index,
        "data-adapttable-part":
          index === plan.length - 1 ? "header-row" : "header-group-row",
      },
      () => [
        ...(index === 0 ? leading(plan.length) : []),
        ...row.map((item) =>
          item.kind === "leaf"
            ? column(item.key, { rowspan: item.rowSpan })
            : group(item)
        ),
        ...(index === 0 ? trailing(plan.length) : []),
      ]
    )
  );
}

/** The toggle in a native button, for a kit without one of its own. */
export function plainColumnGroupToggle(props: ColumnGroupToggleProps): VNode {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        h(
          "button",
          {
            type: "button",
            "data-adapttable-part": "column-group-toggle",
            "aria-expanded": expanded,
            "aria-label": label,
            title: label,
            class: className,
            onClick,
          },
          [h("span", { "aria-hidden": "true" }, expanded ? "−" : "+")]
        ),
    },
  });
}
