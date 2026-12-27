// @vitest-environment node
import { createMemoryAdapter, type UrlStateAdapter } from "@adapttable/core";
import { expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { urlState } from "../src/features/urlState";
import { surfaceTable } from "./fixtures/surfaceTable";

const ROWS = ["ada", "bea", "cy"].map((id) => ({ id }));

/** The ids of the rows a server draws for one request. */
async function served(adapter?: UrlStateAdapter): Promise<readonly string[]> {
  const Table = surfaceTable<{ id: string }>(() => ({
    data: ROWS,
    columns: [{ key: "id", sortable: true }],
    rowKey: (row) => row.id,
    forceMobile: false,
    features: [urlState({ key: "people", adapter })],
  }));
  const html = await renderToString(createSSRApp({ render: () => h(Table) }));
  return [...html.matchAll(/data-row-id="(\w+)"/g)].map((match) => match[1]!);
}

it("draws the view of the request's address on the server", async () => {
  expect(typeof window).toBe("undefined");
  expect(
    await Promise.all([
      served(createMemoryAdapter("?people.sort=id:desc&people.limit=2")),
      served(createMemoryAdapter("?people.q=bea")),
    ])
  ).toEqual([["cy", "bea"], ["bea"]]);
});

it("draws the defaults where the server is not told the address", async () => {
  expect(await served()).toEqual(["ada", "bea", "cy"]);
});
