/** The Vue host-controls page's list layout: three invoices to a line. */
import type { CustomLayoutView } from "@adapttable/vue/features";
import { h, type VNode } from "vue";

import type { HostInvoice } from "../hostControls";

function item(
  view: CustomLayoutView<HostInvoice>,
  row: HostInvoice,
  index: number
): VNode {
  return h(
    "article",
    {
      key: view.rowId(row),
      class: "host-controls__item",
      ...view.itemProps(row, index),
    },
    [
      h("h3", row.number),
      h("span", row.customer),
      h("span", `${row.status} · ${row.date}`),
      h("span", [view.cell(row, "amount")]),
    ]
  );
}

/** Draws the window line by line, or every row when nothing windows it. */
export function invoiceList(view: CustomLayoutView<HostInvoice>): VNode {
  const virtual = view.virtual;
  if (!virtual)
    return h(
      "div",
      { ...view.containerProps, class: "host-controls__line" },
      view.rows.map((row, index) => item(view, row, index))
    );
  return h("div", view.containerProps, [
    h("div", { style: { height: `${String(virtual.before)}px` } }),
    ...virtual.lines.map((line) =>
      h(
        "div",
        {
          key: line.key,
          class: "host-controls__line",
          ...virtual.lineProps(line),
        },
        line.items.map(({ row, index }) => item(view, row, index))
      )
    ),
    h("div", { style: { height: `${String(virtual.after)}px` } }),
  ]);
}
