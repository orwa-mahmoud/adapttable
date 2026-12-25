import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";

import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { extraRows, pinnedSummaryRows, rowPinning } from "../src/rows";
import { KIT_MOTION_MS, node } from "./mount";
import { installSsrTeleports } from "./ssr-teleports";
interface Row {
  id: string;
  name: string;
}
const rows: Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
function app(mobile: boolean) {
  const instance = createSSRApp(() =>
    h(DataTable<Row>, {
      data: rows,
      columns: [{ key: "name" }],
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: mobile,
      features: [
        cards(),
        rowPinning({ pinnedRowIds: { top: ["b"], bottom: [] } }),
        pinnedSummaryRows<Row>({ bottom: [{ id: "sum", name: "Total" }] }),
        extraRows([
          {
            key: "note",
            kind: "fullWidth",
            beforeRowId: "a",
            render: () => "Note",
          },
        ]),
      ],
    })
  );
  return instance;
}
describe("BootstrapVue Next row surface hydration", () => {
  for (const mobile of [false, true]) {
    it(`adopts the native rows and reorders accepted pins only after activation, mobile=${mobile}`, async () => {
      const context: SSRContext = {};
      const root = document.createElement("div");
      root.innerHTML = await renderToString(app(mobile), context);
      const cleanup = installSsrTeleports(context);
      document.body.append(root);
      const first = node<HTMLElement>(root, '[data-row-id="a"]');
      const pinned = node<HTMLElement>(root, '[data-row-id="b"]');
      expect(root.querySelector("[data-row-id]")).toBe(first);
      const client = app(mobile);
      const warnings: string[] = [];
      client.config.warnHandler = (message) => warnings.push(message);
      const errors = vi.spyOn(console, "error");
      try {
        client.mount(root);
        await nextTick();
        await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
        await nextTick();
        expect(node(root, '[data-row-id="a"]')).toBe(first);
        expect(node(root, '[data-row-id="b"]')).toBe(pinned);
        expect(root.querySelector("[data-row-id]")).toBe(pinned);
        expect(pinned.getAttribute("data-adapttable-part")).toBe("pinned-top");
        expect(
          node<HTMLButtonElement>(
            pinned,
            '[data-adapttable-part="action-button"]'
          ).classList.contains("btn")
        ).toBe(true);
        expect(root.textContent).toContain("Total");
        expect(root.textContent).toContain("Note");
        expect(warnings).toEqual([]);
        expect(errors).not.toHaveBeenCalled();
      } finally {
        client.unmount();
        root.remove();
        cleanup();
      }
    });
  }
});
