import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type cards,
  type filters,
  type grouping,
  type headerFilters,
  type rowDetail,
  type selection,
  urlState,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { find, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared hydration suite drives it. */
export interface VueHydrationKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  readonly filters: typeof filters;
  readonly grouping: typeof grouping;
  readonly headerFilters: typeof headerFilters;
  readonly rowDetail: typeof rowDetail;
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Core" },
];
const COLUMNS = [
  { key: "name", header: "Name", sortable: true },
  { key: "team", header: "Team", sortable: true },
];

/**
 * The shared hydration suite: the page a server drew is the page the browser
 * draws first, sorted header, filters, selection and cards included.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function hydrationTests(
  kit: VueHydrationKit
): readonly ConformanceTest[] {
  const cases = {
    "a sorted table with header filters, selection and row details": {
      forceMobile: false,
      features: () => [
        kit.selection(),
        kit.filters<Row>([{ key: "team", type: "text" }]),
        kit.headerFilters(),
        kit.rowDetail<Row>((row) => h("p", row.name)),
      ],
      drawn: "sort-button",
    },
    "a grouped list of cards": {
      forceMobile: true,
      features: () => [kit.cards(), kit.selection(), kit.grouping<Row>("team")],
      drawn: "group-card",
    },
  };
  return collectConformanceTests(({ it }) => {
    for (const [name, { forceMobile, features, drawn }] of Object.entries(
      cases
    ))
      it(`takes over ${name} as the server drew it`, async () => {
        const app = () => {
          const value = createSSRApp({
            render: () =>
              h(kit.DataTable, {
                data: ROWS,
                columns: COLUMNS,
                rowKey: (row: Row) => row.id,
                forceMobile,
                features: [
                  urlState({
                    adapter: createMemoryAdapter("?sortBy=name&sortDir=desc"),
                  }),
                  ...features(),
                ],
              }),
          });
          kit.install?.(value);
          return value;
        };
        const root = document.createElement("div");
        root.innerHTML = await renderToString(app());
        document.body.append(root);
        const served = find(root, part(drawn));
        const client = app();
        const warnings: string[] = [];
        client.config.warnHandler = (message) => warnings.push(message);
        // Vue reports a page it had to correct on the console, once.
        const error = vi
          .spyOn(console, "error")
          .mockImplementation(() => undefined);
        try {
          client.mount(root);
          await settle();
          expect(warnings).toEqual([]);
          expect(error).not.toHaveBeenCalled();
          expect(find(root, part(drawn))).toBe(served);
        } finally {
          error.mockRestore();
          client.unmount();
          root.remove();
        }
      });
  });
}
