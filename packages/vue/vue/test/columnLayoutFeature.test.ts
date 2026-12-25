import type { ColumnLayoutState } from "@adapttable/core";
import { resetDevWarnings } from "@adapttable/core/binding";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type EffectScope, effectScope, nextTick, shallowRef } from "vue";

import {
  columnLayout,
  resizableColumns,
} from "../src/features/headlessFactories";
import type { TableFeature } from "../src/features/tableFeature";
import { useDataTable } from "../src/headlessDataTable";
import { useFrontendData } from "../src/source/useFrontendData";
import {
  useDataTableShell,
  type UseDataTableShellOptions,
} from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
}

const rows: readonly Row[] = [{ id: "a", name: "Ada" }];
const columns = [
  { key: "name", header: "Name", renameable: true },
  { key: "note", header: "Note" },
  { key: "id", header: "Id" },
];
const rowKey = (row: Row): string => row.id;
const layout: ColumnLayoutState = {
  hidden: ["note"],
  order: ["id", "name"],
  pinned: { id: "start" },
  widths: { name: 240 },
};
const NOTICE = "no layout feature is composed";

/**
 * A passed layout is applied by a layout feature. `columnLayout()` is the one
 * that applies it and adds nothing else; a table that passes a layout with no
 * such feature says so in development.
 */
describe("a passed column layout", () => {
  const scopes: EffectScope[] = [];
  let warn: ReturnType<typeof vi.spyOn>;
  const warned = (): string => warn.mock.calls.flat().join("\n");

  beforeEach(() => {
    resetDevWarnings();
    warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    for (const scope of scopes.splice(0)) scope.stop();
    warn.mockRestore();
    resetDevWarnings();
  });

  function shell(
    features: readonly TableFeature<Row>[],
    options: Partial<UseDataTableShellOptions<Row>>
  ) {
    const scope = effectScope();
    scopes.push(scope);
    const made = scope.run(() =>
      useDataTableShell<Row>({
        data: rows,
        columns,
        rowKey,
        urlSync: false,
        forceMobile: false,
        features,
        ...options,
      })
    );
    if (!made) throw new Error("shell missing");
    return made;
  }
  const keys = (made: ReturnType<typeof shell>): string[] =>
    made.table.columns.value.map((column) => column.key);

  it("applies its hidden columns, order, pins and widths with columnLayout()", async () => {
    const made = shell([columnLayout()], { defaultColumnLayout: layout });
    await nextTick();

    expect(keys(made)).toEqual(["id", "name"]);
    expect(made.table.layout.value.pinOffset("id")).toEqual({
      side: "start",
      inset: 0,
    });
    expect(made.table.layout.value.pinOffset("name")).toBeUndefined();
    expect(made.table.columnWidths.value).toEqual({ name: 240 });
    expect(warned()).not.toContain(NOTICE);
  });

  it("applies a controlled layout with columnLayout(), and follows it", async () => {
    const controlled = shallowRef<ColumnLayoutState>(layout);
    const made = shell([columnLayout()], {
      columnLayout: controlled,
      onColumnLayoutChange: vi.fn(),
    });
    await nextTick();

    expect(keys(made)).toEqual(["id", "name"]);
    expect(made.table.columnWidths.value).toEqual({ name: 240 });

    controlled.value = { hidden: ["id"], order: [], pinned: {}, widths: {} };
    expect(keys(made)).toEqual(["name", "note"]);
  });

  it("names the feature to add when no layout feature is composed", async () => {
    const made = shell([], { defaultColumnLayout: layout });
    await nextTick();

    // The table draws the declared columns: nothing applied the layout.
    expect(keys(made)).toEqual(["name", "note", "id"]);
    expect(made.table.layout.value.pinOffset("id")).toBeUndefined();
    expect(made.table.columnWidths.value).toEqual({});
    expect(warned()).toContain(NOTICE);
    expect(warned()).toContain("Add `columnLayout()`");
  });

  it("says the same for a controlled layout", async () => {
    shell([], {
      columnLayout: { hidden: ["note"], order: [], pinned: {}, widths: {} },
      onColumnLayoutChange: vi.fn(),
    });
    await nextTick();

    expect(warned()).toContain(NOTICE);
  });

  it("stays quiet when another layout feature applies it", async () => {
    const made = shell([resizableColumns()], { defaultColumnLayout: layout });
    await nextTick();

    expect(keys(made)).toEqual(["id", "name"]);
    expect(warned()).not.toContain(NOTICE);
  });

  it("keeps the declared names without a layout feature, and names the feature", async () => {
    const named = {
      defaultColumnLayout: { names: { name: "Account owner" } },
    };
    const bare = shell([], named);
    await nextTick();

    expect(bare.table.columns.value[0]?.header).not.toBe("Account owner");
    expect(warned()).toContain("the names of a column layout");
    expect(warned()).toContain("Add `columnLayout()`");

    const applied = shell([columnLayout()], named);
    expect(applied.table.columns.value[0]?.header).toBe("Account owner");
  });

  it("stays quiet when no layout is passed", async () => {
    shell([], {});
    await nextTick();

    expect(warned()).not.toContain(NOTICE);
  });

  it("applies the layout once a layout feature is composed, and stops when it leaves", async () => {
    const features = shallowRef<readonly TableFeature<Row>[]>([]);
    const scope = effectScope();
    scopes.push(scope);
    const made = scope.run(() =>
      useDataTableShell<Row>(() => ({
        data: rows,
        columns,
        rowKey,
        urlSync: false,
        forceMobile: false,
        defaultColumnLayout: layout,
        features: features.value,
      }))
    );
    if (!made) throw new Error("shell missing");
    expect(keys(made)).toEqual(["name", "note", "id"]);

    features.value = [columnLayout()];
    await nextTick();
    expect(keys(made)).toEqual(["id", "name"]);

    features.value = [];
    await nextTick();
    expect(keys(made)).toEqual(["name", "note", "id"]);
  });

  it("applies the layout options a headless table is given", async () => {
    const scope = effectScope();
    scopes.push(scope);
    const table = scope.run(() => {
      const source = useFrontendData<Row>({
        data: rows,
        columns,
        getRowId: rowKey,
        urlSync: false,
      });
      return useDataTable<Row>(() => ({
        source: source.value,
        columns,
        rowKey,
        forceMobile: false,
        defaultColumnLayout: layout,
      }));
    });
    if (!table) throw new Error("table missing");
    await nextTick();

    expect(table.columns.value.map((column) => column.key)).toEqual([
      "id",
      "name",
    ]);
    expect(table.columnWidths.value).toEqual({ name: 240 });
    expect(warned()).not.toContain(NOTICE);
  });
});
