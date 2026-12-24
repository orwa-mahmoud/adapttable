import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  rowActions,
  rowDetail,
  rowReorder,
  selection,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared drop-line suite drives it. */
export interface VueRowDropLineKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's row-reorder factory. */
  readonly rowReorder: typeof rowReorder;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's row-detail factory. */
  readonly rowDetail: typeof rowDetail;
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const rows: readonly Row[] = ["a", "b", "c"].map((id) => ({
  id,
  name: `Name ${id}`,
  team: "Core",
}));

/** The cells that lead and close a row, and the row's own. */
const PARTS = [
  "expand-cell",
  "reorder-cell",
  "selection-cell",
  "cell",
  "cell",
  "actions-cell",
];

/**
 * The shared drop-line suite: while a row is dragged, every cell of the row
 * under it draws the line, so a kit whose cells have a background shows it.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowDropLineTests(
  kit: VueRowDropLineKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("names the reorder column without drawing a title, and draws each grip as a hidden icon", async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: rows,
            columns: [{ key: "name", header: "Name" }],
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: false,
            labels: { reorderRow: "Move this row" },
            features: [kit.rowReorder<Row>(() => undefined)],
          }),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await nextTick();
        await nextTick();
        const header = root.querySelector<HTMLElement>(
          '[data-adapttable-part="reorder-header"]'
        );
        expect(header?.getAttribute("aria-label")).toBe("Move this row");
        expect(header?.textContent.trim()).toBe("");
        expect(header?.style.width).toBe("1%");
        const grips = [
          ...root.querySelectorAll(
            '[data-adapttable-part="row-reorder-handle"]'
          ),
        ];
        expect(grips).toHaveLength(rows.length);
        for (const grip of grips) {
          expect(grip.getAttribute("aria-label")).toBe("Move this row");
          expect(grip.textContent.trim()).toBe("");
          expect(
            grip.querySelectorAll('svg[aria-hidden="true"] circle')
          ).toHaveLength(6);
        }
      } finally {
        app.unmount();
        root.remove();
      }
    });

    it("draws the drop line on every cell of the row under the dragged one, and redraws no other row", async () => {
      const redrawn: string[] = [];
      const root = document.createElement("div");
      document.body.append(root);
      const features = [
        kit.rowReorder<Row>(() => undefined),
        kit.selection(),
        kit.rowDetail<Row>((row) => h("p", row.name)),
        kit.rowActions<Row>([
          { key: "open", label: "Open", onClick: () => undefined },
        ]),
      ];
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: rows,
            columns: [
              { key: "name", header: "Name", pinned: "left", width: 120 },
              { key: "team", header: "Team" },
            ],
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: false,
            features,
          }),
      });
      kit.install?.(app);
      app.mixin({
        updated(this: {
          $options: { name?: string };
          $props: { row?: { key?: string } };
        }) {
          if (this.$options.name === "AdaptTableRow")
            redrawn.push(this.$props.row?.key ?? "?");
        },
      });
      app.mount(root);
      const settle = async () => {
        await nextTick();
        await nextTick();
      };
      const row = (id: string) => {
        const found = root.querySelector<HTMLElement>(`[data-row-id="${id}"]`);
        if (!found) throw new Error(`Missing row ${id}`);
        return found;
      };
      const cells = (id: string) =>
        [...row(id).querySelectorAll<HTMLElement>("td")].filter(
          (cell) => cell.getAttribute("aria-hidden") !== "true"
        );
      const lines = (id: string) =>
        cells(id).map((cell) => cell.style.boxShadow.includes("inset"));
      const press = async (key: string) => {
        root
          .querySelector('[data-adapttable-part="row-reorder-handle"]')
          ?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        await settle();
      };
      try {
        await settle();
        expect(
          cells("b").map((cell) => cell.getAttribute("data-adapttable-part"))
        ).toEqual(PARTS);
        const pinned = () => cells("b")[3]!.style;
        const { position, width } = pinned();
        await press(" ");
        await press("ArrowDown");
        expect(row("b").getAttribute("data-drop")).toBe("after");
        expect(lines("b")).toEqual(PARTS.map(() => true));
        expect(lines("a")).toEqual(PARTS.map(() => false));
        expect(lines("c")).toEqual(PARTS.map(() => false));
        expect([pinned().position, pinned().width]).toEqual([position, width]);
        redrawn.length = 0;
        await press("ArrowDown");
        expect(lines("b")).toEqual(PARTS.map(() => false));
        expect(lines("c")).toEqual(PARTS.map(() => true));
        expect([...new Set(redrawn)].sort((a, b) => (a < b ? -1 : 1))).toEqual([
          "b",
          "c",
        ]);
        await press("Escape");
        expect(lines("c")).toEqual(PARTS.map(() => false));
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
