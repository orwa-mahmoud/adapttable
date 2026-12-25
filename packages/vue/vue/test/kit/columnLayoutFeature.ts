import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnLayoutState } from "@adapttable/vue";
import type { cards, columnLayout } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared column-layout suite drives it. */
export interface VueColumnLayoutKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** `columnLayout` from the kit's `/column-layout` entry. */
  readonly columnLayout: typeof columnLayout;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
  team: string;
  note: string;
}

const ROWS: readonly Row[] = [
  { id: "1", name: "Ada", team: "Core", note: "On leave" },
  { id: "2", name: "Zoe", team: "Web", note: "New joiner" },
];
const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
  { key: "note", header: "Note" },
];
const LAYOUT: ColumnLayoutState = {
  hidden: ["note"],
  order: ["team", "name"],
  pinned: { team: "start" },
  widths: { name: 240 },
};

async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn += 1) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/**
 * The shared `column-layout-feature.test.ts` suite: `columnLayout()` from a
 * kit's `/column-layout` entry applies the layout a table is given, in that
 * kit's own table and cards, and draws no control. Without it the table keeps
 * its declared columns.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function columnLayoutFeatureTests(
  kit: VueColumnLayoutKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function draw(
      layout: {
        readonly columnLayout?: ColumnLayoutState;
        readonly defaultColumnLayout?: Partial<ColumnLayoutState>;
      },
      { mobile = false, composed = true } = {}
    ): Promise<HTMLElement> {
      const root = document.createElement("div");
      document.body.append(root);
      const features = composed ? [kit.columnLayout()] : [];
      const app = createApp({
        setup: () => () =>
          h(kit.DataTable, {
            data: ROWS,
            columns: COLUMNS,
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: mobile,
            features: [kit.cards(), features],
            ...layout,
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

    /** The data columns the header draws, first to last. */
    const headerKeys = (root: HTMLElement): (string | undefined)[] => [
      ...new Set(
        [...root.querySelectorAll<HTMLElement>("thead [data-column-key]")].map(
          (cell) => cell.dataset.columnKey
        )
      ),
    ];
    const head = (root: HTMLElement, key: string): HTMLElement => {
      const cell = root.querySelector<HTMLElement>(
        `thead [data-column-key="${key}"]`
      );
      if (!cell) throw new Error(`no header cell is drawn for "${key}"`);
      return cell;
    };
    const bodyCell = (root: HTMLElement, key: string): HTMLElement => {
      const cell = root.querySelector<HTMLElement>(
        `tbody [data-column-key="${key}"]`
      );
      if (!cell) throw new Error(`no body cell is drawn for "${key}"`);
      return cell;
    };
    const part = (root: HTMLElement, name: string): HTMLElement | null =>
      root.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    describe("columnLayout()", () => {
      it("leaves out the hidden column and draws the rest in the layout's order", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(headerKeys(root)).toEqual(["team", "name"]);
        expect(root.textContent).not.toContain("On leave");
        expect(root.textContent).toContain("Ada");
      });

      it("pins the pinned column and no other", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(
          Number.parseFloat(bodyCell(root, "team").style.insetInlineStart)
        ).toBe(0);
        expect(bodyCell(root, "name").style.insetInlineStart).toBe("");
      });

      it("gives a column the layout's width", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(head(root, "name").style.width).toBe("240px");
      });

      it("applies a controlled layout the same way", async () => {
        const root = await draw({ columnLayout: LAYOUT });

        expect(headerKeys(root)).toEqual(["team", "name"]);
        expect(head(root, "name").style.width).toBe("240px");
      });

      it("draws no columns menu and no resize handle", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(part(root, "column-menu-button")).toBeNull();
        expect(part(root, "resize-handle")).toBeNull();
      });

      it("leaves the hidden column off the cards", async () => {
        const root = await draw(
          { defaultColumnLayout: LAYOUT },
          { mobile: true }
        );

        expect(root.textContent).toContain("Ada");
        expect(root.textContent).toContain("Core");
        expect(root.textContent).not.toContain("On leave");
      });

      it("keeps the declared columns when the feature is not composed", async () => {
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        const root = await draw(
          { defaultColumnLayout: LAYOUT },
          { composed: false }
        );
        // The table says which feature the layout is waiting for.
        expect(warn.mock.calls.flat().join("\n")).toContain(
          "Add `columnLayout()` from the kit's `/column-layout` entry"
        );
        warn.mockClear();

        expect(headerKeys(root)).toEqual(["name", "team", "note"]);
        expect(bodyCell(root, "team").style.insetInlineStart).toBe("");
        expect(head(root, "name").style.width).not.toBe("240px");
      });
    });
  });
}
