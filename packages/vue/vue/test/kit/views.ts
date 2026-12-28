import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import {
  type cards,
  type CustomLayoutView,
  urlState,
  views,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

import { mountTable } from "./harness";

/** A Vue kit as the shared views suite drives it. */
export interface VueViewsKit {
  /** The kit's `search`. */
  readonly search: ReturnType<typeof createAdapterSearchFeature>;
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's name, as test titles show it. */
  readonly name: string;
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = Array.from({ length: 30 }, (_, index) => ({
  id: String(index),
  name: `Name ${String(index)}`,
}));

const COLUMNS = [
  { key: "name", header: "Name", accessor: (row: Row) => row.name },
];

function memorySearch(initial: string) {
  let search = initial;
  return {
    getSearch: () => search,
    setSearch(next: string) {
      search = next.replace(/^\?/, "");
    },
    subscribe() {
      return () => undefined;
    },
  };
}

async function until(read: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (read()) return;
    await nextTick();
    await Promise.resolve();
  }
  throw new Error("the table did not reach the expected state");
}

const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

/**
 * The shared `views.test.ts` suite: a host view mode replaces only the body,
 * and `cards` draws the kit's own card layout at any width.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function viewsTests(kit: VueViewsKit): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it }) => {
    const list = (view: CustomLayoutView<Row>) =>
      h(
        "ul",
        view.containerProps,
        view.rows.map((row, index) =>
          h("li", { key: row.id, ...view.itemProps(row, index) }, row.name)
        )
      );

    function mount(search: string): () => void {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: ROWS,
            columns: COLUMNS,
            rowKey: (row: Row) => row.id,
            forceMobile: false,
            features: [
              urlState({ adapter: memorySearch(search) }),
              kit.cards(),
              kit.search(),
              views<Row>({
                modes: [{ key: "list", label: "List", render: list }],
              }),
            ],
          }),
      });
      kit.install?.(app);
      app.mount(root);
      return () => {
        app.unmount();
        root.remove();
      };
    }

    describe(`views (${kit.name})`, () => {
      it("draws a host layout in place of the body and keeps the toolbar and the pager", async () => {
        const release = mount("view=list&limit=10");
        try {
          await until(() => part("view-body") !== null);
          expect(
            document.querySelectorAll('[data-adapttable-part="view-item"]')
          ).toHaveLength(10);
          expect(document.querySelector("thead")).toBeNull();
          expect(part("cards")).toBeNull();
          expect(part("toolbar")).not.toBeNull();
          expect(part("footer")).not.toBeNull();
        } finally {
          release();
        }
      });

      it("draws a host layout with the function the page declares now", async () => {
        // A layout written in the page's template reads the page's own values.
        const declare = (heading: string) => ({
          features: [
            urlState({ adapter: memorySearch("view=board") }),
            views<Row>({
              modes: [
                {
                  key: "board",
                  label: heading,
                  render: () => h("h2", heading),
                },
              ],
            }),
          ],
        });
        const { root, change, unmount } = await mountTable(kit, {
          data: ROWS,
          columns: COLUMNS,
          ...declare("This week"),
        });
        expect(root.querySelector("h2")?.textContent).toBe("This week");
        await change(declare("Next week"));
        expect(root.querySelector("h2")?.textContent).toBe("Next week");
        unmount();
      });

      it("draws the kit's cards at desktop width in cards mode", async () => {
        const release = mount("view=cards&limit=10");
        try {
          await until(() => part("cards") !== null);
          expect(document.querySelector("thead")).toBeNull();
        } finally {
          release();
        }
      });

      it("draws the table by default", async () => {
        const release = mount("limit=10");
        try {
          await until(() => document.querySelector("thead") !== null);
          expect(part("view-body")).toBeNull();
        } finally {
          release();
        }
      });
    });
  });
}
