/**
 * Rows a kit draws through a component of its own: `useElementRef` calls a
 * ref once for an element, and again only for another ref or element.
 */
import { afterEach, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  type PropType,
  shallowRef,
} from "vue";

import type { ElementRef } from "../src/attrs";
import type { TableFeature } from "../src/features/tableFeature";
import type {
  DesktopTableModel,
  TableRowModel,
} from "../src/layout/tableModels";
import { virtualize } from "../src/specialized/virtualize";
import { useDataTableShell } from "../src/useDataTableShell";
import { useElementRef } from "../src/useElementRef";

interface Row {
  readonly id: string;
}

/** A windowed body is a list of slots; a plain one is its rows. */
const drawnRows = ({
  bodySlots,
  rows,
}: DesktopTableModel<Row>): readonly TableRowModel<Row>[] =>
  bodySlots?.flatMap((slot) => (slot.kind === "row" ? [slot.wiring] : [])) ??
  rows;

const releases: (() => void)[] = [];
afterEach(() => {
  releases.splice(0).forEach((release) => release());
  vi.restoreAllMocks();
});

/** Mounts thirty rows, each 120px high, in a box that shows 240px of them. */
async function mount(features: readonly TableFeature<Row>[]) {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(240);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const height = this.dataset.rowId === undefined ? 240 : 120;
      return new DOMRect(0, 0, 400, height);
    }
  );
  const draws: string[] = [];
  const KitRow = defineComponent({
    props: {
      row: { type: Object as PropType<TableRowModel<Row>>, required: true },
    },
    setup(props) {
      const element = shallowRef<HTMLElement | null>(null);
      useElementRef<Element>(
        () => element.value,
        () => props.row.attrs.ref as ElementRef<Element> | undefined
      );
      return () => {
        draws.push(props.row.key);
        return h("div", { ref: element, "data-row-id": props.row.key });
      };
    },
  });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    defineComponent({
      setup() {
        const shell = useDataTableShell<Row>({
          data: Array.from({ length: 30 }, (_, index) => ({
            id: String(index),
          })),
          columns: [{ key: "id" }],
          rowKey: (row) => row.id,
          forceMobile: false,
          defaults: { limit: 30 },
          paginationMode: "infinite",
          urlSync: false,
          features,
        });
        const surface = (node: unknown) => {
          if (node instanceof HTMLElement)
            shell.setSurface({
              rootElement: () => root,
              scrollElement: () => node,
            });
        };
        return () =>
          h(
            "div",
            { ref: surface, "data-adapttable-part": "scroll-box" },
            drawnRows(shell.desktop.value).map((row) =>
              h(KitRow, { key: row.key, row })
            )
          );
      },
    })
  );
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  for (let turn = 0; turn < 6; turn += 1) await nextTick();
  return {
    drawn: root.querySelectorAll("[data-row-id]").length,
    drawsOf: (key: string) => draws.filter((drawn) => drawn === key).length,
  };
}

it("counts the heights of rows drawn before the window is live", async () => {
  const { drawn, drawsOf } = await mount([
    virtualize({ maxHeight: 240, estimateRowSize: 40, virtualOverscan: 0 }),
  ]);
  // Two rows of 120px fill the box, and the window keeps one beside them; by
  // the estimate it would hold six.
  expect(drawn).toBeGreaterThanOrEqual(2);
  expect(drawn).toBeLessThanOrEqual(3);
  // Once when the table is drawn, once when the window goes live.
  expect(drawsOf("0")).toBe(2);
});

it("draws each row of a table without a window once", async () => {
  const { drawn, drawsOf } = await mount([]);
  expect(drawn).toBe(30);
  expect(drawsOf("0")).toBe(1);
});
