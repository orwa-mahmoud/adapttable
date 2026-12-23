/**
 * A long table whose row window does not load draws every row: the one
 * already showing its first screenful, and any table mounted after it.
 */
import { resetDevWarnings } from "@adapttable/core/binding";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import type { ColumnDef } from "../src/columnDef";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import { useDataTableShell } from "../src/useDataTableShell";

const gate = vi.hoisted(() => {
  let fail: () => void = () => undefined;
  const failed = new Promise<never>((_resolve, reject) => {
    fail = () => {
      reject(new Error("window failed"));
    };
  });
  return { failed, fail: () => fail() };
});
vi.mock("../src/features/windowLoader", () => ({
  virtualize: () => gate.failed,
}));

interface Row {
  readonly id: string;
}
const data: readonly Row[] = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
}));
const columns: readonly ColumnDef<Row>[] = [{ key: "id" }];
const slots: TableChromeSlots<Row> = {
  SortButton: ({ attrs, content }) => h("button", attrs, [content]),
  SelectionCheckbox: ({ attrs }) => h("input", attrs),
  RowActions: () => null,
};

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  resetDevWarnings();
  vi.restoreAllMocks();
});

function mountTable(): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    defineComponent({
      setup() {
        const shell = useDataTableShell<Row>(() => ({
          data,
          columns,
          rowKey: (row: Row) => row.id,
          urlSync: false,
          paginationMode: "infinite",
          defaults: { limit: data.length },
          forceMobile: false,
        }));
        return () => DesktopTableChrome({ model: shell.desktop.value, slots });
      },
    })
  );
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

const drawn = (root: Element): number =>
  root.querySelectorAll("[data-row-id]").length;
const spacers = (root: Element): number =>
  root.querySelectorAll('[data-adapttable-part="virtual-spacer"]').length;

describe("a long table whose row window does not load", () => {
  it("draws every row once the load fails, and from the start in a later table", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const first = mountTable();
    await nextTick();
    expect(drawn(first)).toBeLessThan(60);
    expect(spacers(first)).toBe(2);

    gate.fail();
    await vi.waitFor(() => {
      expect(drawn(first)).toBe(data.length);
    });
    expect(spacers(first)).toBe(0);

    const second = mountTable();
    await nextTick();
    expect(drawn(second)).toBe(data.length);
    expect(spacers(second)).toBe(0);
  });
});
