import type {
  DesktopTableModel,
  TableBodySlot,
  TableRowModel,
} from "@adapttable/vue";
import {
  type DataTableClassNames,
  desktopRowContext,
  elementRef,
  EXTRA_ROW_PARTS,
  extraUncoveredColSpans,
  mergeVueAttrs,
  railCellAttrs,
  selectionCheckboxControl,
  tableCellProps,
  type TableChromeSlots,
  tableRowView,
} from "@adapttable/vue/adapter";
import { Fragment, h, type VNode, type VNodeChild } from "vue";

import { vuetifyCellContent } from "./cellContent";
import { vuetifyColumnSpacer } from "./headers";
import { requiredControl } from "./requiredControl";

/** Rows are already ordered, spanned, pinned and windowed by the binding. */
export function vuetifyBodyRows<TRow>(
  model: DesktopTableModel<TRow>,
  controls: TableChromeSlots<TRow>,
  names: DataTableClassNames
): VNode[] {
  function dataRow(row: TableRowModel<TRow>): VNode {
    const cells: VNodeChild[] = [];
    if (model.expandLabel)
      cells.push(
        h(
          "td",
          railCellAttrs(
            model,
            "expand",
            false,
            mergeVueAttrs(row.expandCellAttrs ?? {}, {
              "data-adapttable-part": "expand-cell",
              class: [names.td, names.expandCell],
            }),
            row
          ),
          [
            row.detail
              ? requiredControl(
                  controls.RowDetailToggle,
                  "RowDetailToggle"
                )({
                  attrs: mergeVueAttrs(row.detail.toggleAttrs, {
                    class: [names.expandButton, names.expandToggle],
                  }),
                  expanded: row.detail.expanded,
                })
              : null,
          ]
        )
      );
    if (model.reorderLabel)
      cells.push(
        h(
          "td",
          railCellAttrs(
            model,
            "reorder",
            false,
            {
              "data-adapttable-part": "reorder-cell",
              class: [names.td, names.reorderCell],
            },
            row
          ),
          [row.reorder?.(false)]
        )
      );
    if (model.headerCheckboxAttrs)
      cells.push(
        h(
          "td",
          railCellAttrs(
            model,
            "selection",
            false,
            {
              "data-adapttable-part": "selection-cell",
              class: names.selectionCell,
            },
            row
          ),
          [
            row.checkboxAttrs
              ? controls.SelectionCheckbox({
                  ...selectionCheckboxControl(row.checkboxAttrs),
                  attrs: mergeVueAttrs(row.checkboxAttrs, {
                    "data-adapttable-part": "checkbox",
                    class: names.selectionCheckbox,
                  }),
                  header: false,
                })
              : null,
          ]
        )
      );
    cells.push(
      vuetifyColumnSpacer(model, "td", "start"),
      ...row.cells.map((cell) =>
        h("td", tableCellProps(cell, names.td, row), [
          vuetifyCellContent(cell, row, controls, names, !model.expandLabel),
        ])
      ),
      vuetifyColumnSpacer(model, "td", "end")
    );
    if (model.actionsLabel)
      cells.push(
        h(
          "td",
          railCellAttrs(
            model,
            "actions",
            false,
            {
              "data-adapttable-part": "actions-cell",
              class: names.actionsCell,
            },
            row
          ),
          [
            row.editActions?.(),
            row.actionControls?.length
              ? requiredControl(
                  controls.RowActions,
                  "RowActions"
                )({ row: row.row, controls: row.actionControls, mobile: false })
              : null,
          ]
        )
      );
    const data = h(
      "tr",
      { ...mergeVueAttrs(row.attrs, { class: names.tr }), key: row.key },
      cells
    );
    if (!row.detail?.expanded) return data;
    return h(Fragment, { key: row.key }, [
      data,
      h(
        "tr",
        {
          "data-adapttable-part": "detail-row",
          class: names.detailRow,
          ref: row.detail.measure ? elementRef(row.detail.measure) : undefined,
        },
        [
          h(
            "td",
            {
              colspan: model.columnCount,
              "data-adapttable-part": "detail-cell",
              class: names.detailCell,
            },
            [row.detail.render()]
          ),
        ]
      ),
    ]);
  }
  // Each row in a component of its own: it redraws for its own changes.
  const rowContext = desktopRowContext(controls, model);
  function rowView(row: TableRowModel<TRow>): VNode {
    return tableRowView(
      row,
      { model: rowContext, controls, classNames: names },
      () => dataRow(row)
    );
  }
  function bodySlot(slot: TableBodySlot<TRow>): VNode {
    switch (slot.kind) {
      case "row":
        return rowView(slot.wiring);
      case "group":
        return h(Fragment, { key: slot.key }, [
          requiredControl(
            controls.GroupRow,
            "GroupRow"
          )({
            slot,
            columnCount: model.columnCount,
            mobile: false,
            classNames: names,
          }),
        ]);
      case "virtualPad":
        return h(
          "tr",
          {
            key: slot.key,
            "aria-hidden": "true",
            "data-adapttable-part": "virtual-spacer",
            class: names.virtualSpacer,
          },
          [
            h("td", {
              colspan: slot.colSpan,
              style: { height: `${slot.height}px`, padding: 0, border: 0 },
            }),
          ]
        );
      default: {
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
      }
    }
  }
  return model.bodySlots
    ? model.bodySlots.map(bodySlot)
    : model.rows.map(rowView);
}
