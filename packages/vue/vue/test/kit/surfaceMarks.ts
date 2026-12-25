import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, rowActions, selection } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared surface-mark suite drives it. */
export interface VueSurfaceMarkKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
}

const rows: readonly Row[] = ["a", "b", "c", "d", "e"].map((id) => ({
  id,
  name: `Name ${id}`,
}));

const part = (name: string) => `[data-adapttable-part="${name}"]`;

/**
 * The shared surface-mark suite: every Vue kit says which row is selected,
 * which page is open, how a phone list is sorted and why an action is blocked.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function surfaceMarkTests(
  kit: VueSurfaceMarkKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(props: Readonly<Record<string, unknown>>) {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: rows,
            columns: COLUMNS,
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: false,
            ...props,
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await settle();
      return root;
    }

    for (const mobile of [false, true]) {
      const surface = mobile ? "card" : "row";
      it(`marks the selected ${surface} and no other`, async () => {
        const root = await mount({
          forceMobile: mobile,
          features: [kit.cards(), kit.selection({ defaultSelectedIds: ["b"] })],
        });
        const marked = mobile ? "[data-selected]" : '[aria-selected="true"]';
        const selected = [
          ...root.querySelectorAll<HTMLElement>(`[data-row-id]${marked}`),
        ];
        expect(selected.map((row) => row.dataset.rowId)).toEqual(["b"]);
      });
    }

    it("marks one page as the current one, and moves the mark", async () => {
      const root = await mount({ defaults: { limit: 2 } });
      const current = () =>
        [...root.querySelectorAll<HTMLElement>('[aria-current="page"]')].map(
          (page) => page.textContent?.trim()
        );
      expect(current()).toEqual(["1"]);
      const second = [
        ...root.querySelectorAll<HTMLElement>(part("page-number")),
      ].find((page) => page.textContent?.trim() === "2");
      second?.click();
      await settle();
      expect(current()).toEqual(["2"]);
    });

    it("offers a phone list its sort and turns the direction with a sort only", async () => {
      const root = await mount({ features: [kit.cards()], forceMobile: true });
      const direction = () =>
        root.querySelector<HTMLButtonElement>(part("sort-direction"));
      expect(root.querySelector(part("sort-select"))).not.toBeNull();
      expect(direction()?.disabled).toBe(true);
      const sorted = await mount({
        features: [kit.cards()],
        forceMobile: true,
        defaults: { sortLevels: [{ key: "name", dir: "asc" }] },
      });
      const names = () =>
        [...sorted.querySelectorAll<HTMLElement>("[data-row-id]")].map(
          (card) => card.dataset.rowId
        );
      expect(names()[0]).toBe("a");
      sorted.querySelector<HTMLButtonElement>(part("sort-direction"))?.click();
      await settle();
      expect(names()[0]).toBe("e");
    });

    it("says why an action is blocked and does not run it", async () => {
      const run = vi.fn();
      const root = await mount({
        features: [
          kit.rowActions<Row>([
            {
              key: "archive",
              label: "Archive",
              onClick: run,
              disabledReason: (row) =>
                row.id === "a" ? "Still in use" : undefined,
            },
          ]),
        ],
      });
      const [blocked, open] = root.querySelectorAll<HTMLButtonElement>(
        part("action-button")
      );
      if (!blocked || !open) throw new Error("The kit drew no action");
      expect(blocked.closest('[title="Still in use"]')).not.toBeNull();
      blocked.click();
      expect(run).not.toHaveBeenCalled();
      open.click();
      await settle();
      expect(run).toHaveBeenCalledTimes(1);
    });
  });
}

const COLUMNS = [{ key: "name", header: "Name", sortable: true }];

async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
}
