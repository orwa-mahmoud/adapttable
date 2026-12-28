import { createHistoryAdapter, createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { urlState } from "@adapttable/vue/features";
import { expect } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { settle, type VueKitTable } from "./harness";

const ROWS = ["ada", "bea", "cy"].map((id) => ({ id, name: id }));
const SEARCH = "?sort=name:desc&limit=2";

/**
 * A table whose server knew the address draws that view at once: the browser
 * takes over the same rows and draws no other view first.
 *
 * @param kit - The kit's table.
 * @returns The tests, in order.
 */
export function servedAddressTests(
  kit: VueKitTable
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    const page = (
      adapter: ReturnType<typeof createMemoryAdapter>,
      props: Readonly<Record<string, unknown>> = {}
    ) => {
      const app = createSSRApp({
        render: () =>
          h(kit.DataTable, {
            data: ROWS,
            columns: [{ key: "name", header: "Name", sortable: true }],
            rowKey: (row: { id: string }) => row.id,
            forceMobile: false,
            features: [urlState({ adapter })],
            ...props,
          }),
      });
      kit.install?.(app);
      return app;
    };

    it("takes over the view the server read from the address", async () => {
      const root = document.createElement("div");
      root.innerHTML = await renderToString(page(createMemoryAdapter(SEARCH)));
      document.body.append(root);
      const rows = () => [
        ...root.querySelectorAll<HTMLElement>("tbody [data-row-id]"),
      ];
      const served = rows();
      expect(served.map((row) => row.dataset.rowId)).toEqual(["cy", "bea"]);

      const before = globalThis.location.href;
      globalThis.history.replaceState(null, "", SEARCH);
      const client = page(createHistoryAdapter());
      const mismatches: string[] = [];
      client.config.warnHandler = (message) => mismatches.push(message);
      try {
        client.mount(root);
        // The first paint: the rows are the ones the server drew.
        expect(rows()).toEqual(served);
        await settle();
        expect(rows().map((row) => row.dataset.rowId)).toEqual(["cy", "bea"]);
        expect(mismatches.filter((text) => /hydrat/i.test(text))).toEqual([]);
      } finally {
        client.unmount();
        root.remove();
        globalThis.history.replaceState(null, "", before);
      }
    });

    it("starts a load-more list at its first rows, on the server too", async () => {
      // The link was copied from a paged table.
      const list = () =>
        page(createMemoryAdapter("?page=2&limit=1"), {
          paginationMode: "infinite",
          defaults: { limit: 1 },
        });
      const root = document.createElement("div");
      root.innerHTML = await renderToString(list());
      document.body.append(root);
      const rows = () =>
        [...root.querySelectorAll<HTMLElement>("tbody [data-row-id]")].map(
          (row) => row.dataset.rowId
        );
      expect(rows()).toEqual(["ada"]);
      const client = list();
      const mismatches: string[] = [];
      client.config.warnHandler = (message) => mismatches.push(message);
      try {
        client.mount(root);
        expect(rows()).toEqual(["ada"]);
        await settle();
        expect(mismatches.filter((text) => /hydrat/i.test(text))).toEqual([]);
      } finally {
        client.unmount();
        root.remove();
      }
    });
  });
}
