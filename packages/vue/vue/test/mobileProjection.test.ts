/**
 * A desktop table never builds its card projection; a table that turns into
 * cards builds it when the cards are drawn.
 */
import { describe, expect, it, vi } from "vitest";
import {
  computed,
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
} from "vue";

import type { ColumnDef } from "../src/columnDef";
import { cards } from "../src/features/cards";
import { cellSpan, extraRows } from "../src/features/headlessFactories";
import { rowPinning } from "../src/features/rowPinning";
import type * as CardModels from "../src/layout/cardModels";
import { MobileCardsChrome } from "../src/layout/cardsChrome";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import { virtualize } from "../src/specialized/virtualize";
import { useDataTableShell } from "../src/useDataTableShell";

const counts = vi.hoisted(() => ({ cards: 0 }));

vi.mock("../src/layout/cardModels", async (importOriginal) => {
  const actual = await importOriginal<typeof CardModels>();
  return {
    ...actual,
    useMobileCardsModel: (
      ...args: Parameters<typeof actual.useMobileCardsModel>
    ) => {
      const model = actual.useMobileCardsModel(...args);
      return computed(() => {
        counts.cards += 1;
        return model.value;
      });
    },
  };
});

interface Row {
  id: string;
  name: string;
}
const columns: readonly ColumnDef<Row>[] = [{ key: "name" }];
const slots: TableChromeSlots<Row> = {
  SortButton: (props) => h("button", props.attrs, [props.content]),
  SelectionCheckbox: (props) => h("input", props.attrs),
  RowActions: () => null,
};

describe("the card projection", () => {
  it("is not built while the table draws desktop rows, and is when it draws cards", async () => {
    const data = shallowRef<readonly Row[]>(
      Array.from({ length: 1000 }, (_, index) => ({
        id: String(index),
        name: `Person ${index}`,
      }))
    );
    const mobile = shallowRef(false);
    const element = document.createElement("div");
    document.body.append(element);
    const app = createApp(
      defineComponent({
        setup() {
          const shell = useDataTableShell<Row>(() => ({
            data: data.value,
            columns,
            rowKey: (row) => row.id,
            urlSync: false,
            features: [cards()],
            forceMobile: mobile,
            defaults: { limit: 50 },
          }));
          return () =>
            shell.table.isMobile.value
              ? MobileCardsChrome({ model: shell.mobile.value, slots })
              : DesktopTableChrome({ model: shell.desktop.value, slots });
        },
      })
    );
    app.mount(element);
    await nextTick();
    expect(element.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
    data.value = data.value.map((row) => ({ ...row, name: `${row.name}!` }));
    await nextTick();
    expect(counts.cards).toBe(0);

    mobile.value = true;
    await nextTick();
    expect(counts.cards).toBeGreaterThan(0);
    expect(element.querySelectorAll("article").length).toBeGreaterThan(0);

    mobile.value = false;
    await nextTick();
    const afterLeaving = counts.cards;
    data.value = data.value.map((row) => ({ ...row, name: `${row.name}?` }));
    await nextTick();
    expect(counts.cards).toBe(afterLeaving);
    app.unmount();
    element.remove();
  });

  it.each([
    { name: "spans", features: [cellSpan<Row>(() => undefined)] },
    { name: "extra rows", features: [extraRows([])] },
    { name: "pinned rows", features: [rowPinning()] },
    { name: "a row window", features: [virtualize({ maxHeight: 400 })] },
  ])(
    "is not built by a desktop body a feature assembles: $name",
    async ({ features }) => {
      counts.cards = 0;
      const mobile = shallowRef(false);
      const element = document.createElement("div");
      document.body.append(element);
      const app = createApp(
        defineComponent({
          setup() {
            const shell = useDataTableShell<Row>(() => ({
              data: [
                { id: "a", name: "Ada" },
                { id: "b", name: "Bea" },
              ],
              columns,
              rowKey: (row) => row.id,
              urlSync: false,
              forceMobile: mobile,
              features: [cards(), features],
            }));
            return () =>
              shell.table.isMobile.value
                ? MobileCardsChrome({ model: shell.mobile.value, slots })
                : DesktopTableChrome({ model: shell.desktop.value, slots });
          },
        })
      );
      app.mount(element);
      await nextTick();
      expect(element.querySelectorAll("tbody [data-row-id]")).toHaveLength(2);
      expect(counts.cards).toBe(0);
      mobile.value = true;
      await nextTick();
      expect(counts.cards).toBeGreaterThan(0);
      app.unmount();
      element.remove();
    }
  );
});
