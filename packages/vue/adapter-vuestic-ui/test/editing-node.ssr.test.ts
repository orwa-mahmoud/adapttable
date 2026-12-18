// @vitest-environment node
import { expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { DataTable } from "../src";
import { batchEditing, editing, rowEditing } from "../src/editing";
interface Row {
  id: string;
  name: string;
}
it.each(["cell", "row", "batch"] as const)(
  "server-renders %s editing with genuine Vuestic UI controls",
  async (mode) => {
    expect(typeof document).toBe("undefined");
    const features = {
      cell: editing<Row>(() => undefined),
      row: rowEditing<Row>(() => undefined),
      batch: batchEditing<Row>(() => undefined),
    };
    const feature = features[mode];
    const app = createSSRApp({
      render: () =>
        h(DataTable<Row>, {
          data: [{ id: "a", name: "Ada" }],
          columns: [{ key: "name", editable: true }],
          rowKey: (row) => row.id,
          urlSync: false,
          forceMobile: false,
          dir: "rtl",
          features: [feature],
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('data-row-id="a"');
    expect(html).toContain('dir="rtl"');
    // A batch editor's part reaches Vuestic UI's native input at mount; its
    // server markup is the kit's input (see the parked decision on part placement).
    const markers = {
      cell: 'data-adapttable-part="edit-cell-activate"',
      row: 'data-adapttable-part="row-edit-begin"',
      batch: 'class="va-input__content__input"',
    };
    expect(html).toContain(markers[mode]);
  }
);
