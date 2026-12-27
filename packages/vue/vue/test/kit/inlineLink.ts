import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type filters,
  useFilter,
  usePagination,
  useSort,
  useTableLink,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { createApp, defineComponent, h, shallowRef } from "vue";

import { settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared table-link suite drives it. */
export interface VueInlineLinkKit extends VueKitTable {
  /** The kit's filters factory. */
  readonly filters: typeof filters;
}

interface Row {
  id: string;
  name: string;
  team: string;
}
const ROWS: readonly Row[] = Array.from({ length: 12 }, (_, index) => ({
  id: String(index),
  name: `Person ${String(index)}`,
  team: index % 2 ? "Core" : "Kits",
}));

/**
 * Controls bound through a table link, in the component that also draws the
 * table with its options written in the template: each draw hands the table
 * new objects, and the controls still settle.
 *
 * @param kit - The kit's table and filters.
 * @returns The tests, in order.
 */
export function inlineLinkTests(
  kit: VueInlineLinkKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("draws the app's own controls beside a table written in its template", async () => {
      let draws = 0;
      const load = vi.fn(async () => {
        // A load that never settles the page would run on without end.
        if (load.mock.calls.length > 10)
          return new Promise<string[]>(() => undefined);
        return Promise.resolve(["Core", "Kits"]);
      });
      const Page = defineComponent(() => {
        const link = useTableLink<Row>();
        const pagination = usePagination(link);
        const sort = useSort(link);
        const team = useFilter(link, "team");
        return () => {
          draws += 1;
          return [
            h(
              "output",
              `${String(pagination.page)} of ${String(pagination.totalPages)}, ${String(sort.options.length)} sorts, ${team.options.map((option) => option.label).join("+")}`
            ),
            h("button", { onClick: () => (pagination.page += 1) }),
            h(kit.DataTable, {
              data: ROWS,
              columns: [{ key: "name", sortable: true }, { key: "team" }],
              rowKey: (row: Row) => row.id,
              defaults: { limit: 5 },
              features: [
                link.feature,
                kit.filters<Row>([
                  {
                    key: "team",
                    type: "select",
                    options: async () =>
                      (await load()).map((value) => ({ value, label: value })),
                  },
                ]),
              ],
            }),
          ];
        };
      });
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp(Page);
      kit.install?.(app);
      app.mount(root);
      await settle();
      const said = () => root.querySelector("output")?.textContent;
      expect(said()).toMatch(/^1 of 3, \d sorts, Core\+Kits$/);

      root.querySelector("button")?.click();
      await settle();
      expect(said()).toMatch(/^2 of 3/);
      expect(root.querySelectorAll("tbody [data-row-id]")).toHaveLength(5);
      expect(draws).toBeLessThan(12);
      expect(load.mock.calls.length).toBeLessThan(10);
      app.unmount();
      root.remove();
    });

    it("keeps a filter's choices while the page is drawn again", async () => {
      const load = vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return [{ value: "Core", label: "Core team" }];
      });
      const seen: string[] = [];
      const Page = defineComponent(() => {
        const link = useTableLink<Row>();
        const team = useFilter(link, "team");
        const clock = shallowRef(0);
        tick = () => {
          clock.value += 1;
        };
        return () => {
          seen.push(team.options.map((option) => option.label).join());
          return [
            h("output", String(clock.value)),
            h(kit.DataTable, {
              data: ROWS,
              columns: [{ key: "team" }],
              rowKey: (row: Row) => row.id,
              features: [
                link.feature,
                kit.filters<Row>([
                  // A loader of its own with each draw, as a template writes it.
                  { key: "team", type: "select", options: () => load() },
                ]),
              ],
            }),
          ];
        };
      });
      let tick = (): void => undefined;
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp(Page);
      kit.install?.(app);
      app.mount(root);
      await vi.waitFor(() => expect(seen.at(-1)).toBe("Core team"));
      const from = seen.length;
      tick();
      await settle();
      expect(seen.length).toBeGreaterThan(from);
      expect(new Set(seen.slice(from))).toEqual(new Set(["Core team"]));
      app.unmount();
      root.remove();
    });
  });
}
