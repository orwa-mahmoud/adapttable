/**
 * Features a host writes by hand: options set with `feature()` or with an
 * object of its own, and models published on the table's channels.
 */
import {
  type FindInTableState,
  resetDevWarnings,
} from "@adapttable/core/binding";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, reactive, shallowRef } from "vue";

import { FIND_MODEL, rowReorderModelKey } from "../src/adapter";
import { feature, selection } from "../src/features";
import type { TableFeature } from "../src/features/tableFeature";
import type { VueRowReorderModel } from "../src/specialized/rowReorder";
import {
  useDataTableShell,
  type UseDataTableShellOptions,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly name: string;
}
const data: readonly Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bob" },
];
const NOTICE = "brings no code to select rows with";
const stops: (() => void)[] = [];
let warn: ReturnType<typeof vi.spyOn>;
const warned = (): string => warn.mock.calls.flat().join("\n");

beforeEach(() => {
  resetDevWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  warn.mockRestore();
  resetDevWarnings();
});

function table(features: UseDataTableShellOptions<Row>["features"]) {
  const scope = effectScope();
  stops.push(() => {
    scope.stop();
  });
  const shell = scope.run(() =>
    useDataTableShell<Row>({
      data,
      columns: [{ key: "name" }],
      rowKey: (row) => row.id,
      features,
      urlSync: false,
      forceMobile: false,
    })
  );
  if (!shell) throw new Error("Missing shell");
  return shell;
}

const startingAtB = () => selection({ defaultSelectedIds: ["b"] });

describe("rows made selectable without the selection() factory", () => {
  it("selects with feature() and selectable alone", () => {
    const shell = table([feature<Row>("mine", { selectable: true })]);
    shell.desktop.value.rows[1]?.checkboxAttrs?.onChange();
    expect([...(shell.selection.value?.selectedIds.value ?? [])]).toEqual([
      "b",
    ]);
    expect(warned()).not.toContain(NOTICE);
  });

  it("follows the host's ids with feature() and selectedIds", () => {
    const selectedIds = shallowRef<readonly string[]>(["a"]);
    const onSelectionChange = vi.fn();
    const shell = table([
      feature<Row>("mine", { selectedIds, onSelectionChange }),
    ]);
    expect(shell.desktop.value.rows[0]?.checkboxAttrs?.checked).toBe(true);
    shell.selection.value?.toggle("b");
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(["a", "b"]);
    selectedIds.value = [];
    expect(shell.desktop.value.rows[0]?.checkboxAttrs?.checked).toBe(false);
  });

  it.each([
    ["before", (own: TableFeature<Row>) => [own, startingAtB()]],
    ["after", (own: TableFeature<Row>) => [startingAtB(), own]],
  ])(
    "starts from the default ids when a selecting feature joins %s selection()",
    (_place, list) => {
      const features = shallowRef<readonly TableFeature<Row>[]>([]);
      const shell = table(features);
      features.value = list(feature<Row>("mine", { selectable: true }));
      expect([...(shell.selection.value?.selectedIds.value ?? [])]).toEqual([
        "b",
      ]);
    }
  );

  it("starts from the default ids of a feature() that joins a live table", () => {
    const features = shallowRef<readonly TableFeature<Row>[]>([]);
    const shell = table(features);
    features.value = [
      feature<Row>("mine", { selectable: true, defaultSelectedIds: ["a"] }),
    ];
    expect(shell.desktop.value.rows[0]?.checkboxAttrs?.checked).toBe(true);
  });

  it("follows a reactive patch that turns selection on", () => {
    const patch = reactive({ selectable: false });
    const shell = table([feature<Row>("mine", patch)]);
    expect(shell.selection.value).toBeUndefined();
    patch.selectable = true;
    shell.selection.value?.toggle("b");
    expect([...(shell.selection.value?.selectedIds.value ?? [])]).toEqual([
      "b",
    ]);
  });

  it("selects with an object that leaves the code out, once it has loaded", async () => {
    const onSelectionChange = vi.fn();
    const shell = table([
      {
        id: "mine",
        apply: () => ({
          selectable: true,
          defaultSelectedIds: ["a"],
          onSelectionChange,
        }),
      },
    ]);
    await vi.waitFor(() => {
      expect(shell.desktop.value.rows[0]?.checkboxAttrs?.checked).toBe(true);
    });
    shell.desktop.value.rows[1]?.checkboxAttrs?.onChange();
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b"]);
  });

  it("names the feature that selects from the start", () => {
    table([{ id: "mine", apply: () => ({ selectable: true }) }]);
    expect(warned()).toContain(NOTICE);
    expect(warned()).toContain("`selection()`");
  });

  it("says nothing of a feature that turns selection off", () => {
    table([{ id: "mine", apply: () => ({ selectable: false }) }]);
    expect(warned()).not.toContain(NOTICE);
  });
});

describe("a model a host's own feature publishes", () => {
  it("marks the matches of a find state", () => {
    const state = {
      open: true,
      matchKeys: new Set(["1:0"]),
      current: { row: 1, col: 0 },
    } as unknown as FindInTableState;
    const shell = table([
      {
        id: "mine",
        mount: (context) => {
          context.state.set(FIND_MODEL, state);
        },
      },
    ]);
    const marks = shell.desktop.value.rows.map(
      (row) => row.cells[0]?.attrs["data-cell-match"]
    );
    expect(marks).toEqual([undefined, ""]);
  });

  it("draws the drop line and the handle of a reorder model", () => {
    const model = {
      rowAttrs: (rowId: string) =>
        rowId === "b" ? { "data-drop": "before" } : {},
    } as unknown as VueRowReorderModel<Row>;
    const shell = table([
      {
        id: "mine",
        mount: (context) => {
          context.state.set(rowReorderModelKey<Row>(), model);
        },
      },
    ]);
    const [first, second] = shell.desktop.value.rows;
    expect(first?.reorder).toBeTypeOf("function");
    expect(first?.drawCell).toBeUndefined();
    expect(second?.drawCell?.({})).toMatchObject({
      style: { boxShadow: expect.stringContaining("inset") as string },
    });
  });
});
