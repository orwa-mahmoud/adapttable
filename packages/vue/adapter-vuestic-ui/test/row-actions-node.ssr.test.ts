// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowActions } from "../src/row-actions";

interface Row {
  id: string;
  name: string;
}

describe("Vuestic UI actions Node SSR", () => {
  for (const mobile of [false, true]) {
    it(`keeps action resources inactive without opening a dialog, mobile=${mobile}`, async () => {
      expect(typeof window).toBe("undefined");
      expect(typeof document).toBe("undefined");
      const onClick = vi.fn();
      const app = createSSRApp(() =>
        h(DataTable<Row>, {
          data: [{ id: "a", name: "Ada" }],
          columns: [{ key: "name" }],
          rowKey: (row) => row.id,
          urlSync: false,
          forceMobile: mobile,
          features: [
            cards(),
            rowActions<Row>([
              {
                key: "remove",
                label: "Remove row",
                onClick,
                confirm: {
                  title: "Remove?",
                  confirmLabel: "Remove",
                  message: (row) => row.name,
                },
              },
            ]),
          ],
        })
      );
      const html = await renderToString(app);
      expect(html).not.toContain('data-adapttable-part="action-button"');
      expect(html).toContain("Ada");
      // The confirmation is a Vuestic UI modal the adapter mounts on request.
      expect(html).not.toContain("adapttable-vuestic-ui-confirm");
      expect(html).not.toContain("va-modal");
      expect(onClick).not.toHaveBeenCalled();
    });
  }
});
