/**
 * A changed cell is marked in every body: the plain one, and those a feature
 * assembles from spans, extra rows, pinned rows or a row window.
 */
import { afterEach, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, shallowRef } from "vue";

import type { ColumnDef } from "../src/columnDef";
import { cards } from "../src/features/cards";
import { cellSpan, extraRows } from "../src/features/headlessFactories";
import { rowPinning } from "../src/features/rowPinning";
import type { TableFeature } from "../src/features/tableFeature";
import { MobileCardsChrome } from "../src/layout/cardsChrome";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import { virtualize } from "../src/specialized/virtualize";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
  score: number;
}
const rows: readonly Row[] = [
  { id: "a", name: "Ada", score: 1 },
  { id: "b", name: "Bea", score: 2 },
  { id: "c", name: "Cid", score: 3 },
];
const columns: readonly ColumnDef<Row>[] = [{ key: "name" }, { key: "score" }];
const slots: TableChromeSlots<Row> = {
  SortButton: ({ attrs, content }) => h("button", attrs, [content]),
  SelectionCheckbox: ({ attrs }) => h("input", attrs),
  RowActions: () => null,
};
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
});

const bodies: readonly {
  readonly name: string;
  readonly features: readonly TableFeature<Row>[];
}[] = [
  { name: "plain", features: [] },
  { name: "spans", features: [cellSpan<Row>(() => undefined)] },
  { name: "extra rows", features: [extraRows([])] },
  { name: "pinned rows", features: [rowPinning()] },
];
// A window of cards draws none without a measured scroll box, which a test
// document has not: the window is covered as rows.
const windowed = {
  name: "windowed",
  features: [virtualize({ maxHeight: 400 })],
};

for (const mobile of [false, true])
  it.each(mobile ? bodies : [...bodies, windowed])(
    `marks the changed cell and no other: $name, mobile=${String(mobile)}`,
    async ({ features }) => {
      const changed = shallowRef<string>();
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp(
        defineComponent({
          setup() {
            const shell = useDataTableShell<Row>(() => ({
              data: rows,
              columns,
              rowKey: (row) => row.id,
              features: [cards(), features],
              urlSync: false,
              forceMobile: mobile,
              isCellFlashing: (id: string, key: string) =>
                changed.value === `${id}:${key}`,
            }));
            return () =>
              mobile
                ? MobileCardsChrome({ model: shell.mobile.value, slots })
                : DesktopTableChrome({ model: shell.desktop.value, slots });
          },
        })
      );
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await nextTick();
      expect(root.querySelector("[data-flash]")).toBeNull();

      changed.value = "b:score";
      await nextTick();
      const marked = [...root.querySelectorAll<HTMLElement>("[data-flash]")];
      expect(marked.map((cell) => cell.textContent)).toEqual(["2"]);
      expect(
        marked[0]?.closest("[data-row-id]")?.getAttribute("data-row-id")
      ).toBe("b");

      changed.value = undefined;
      await nextTick();
      expect(root.querySelector("[data-flash]")).toBeNull();
    }
  );
