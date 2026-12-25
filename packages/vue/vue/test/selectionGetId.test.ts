/**
 * `selection({ getId })` selects rows by an id that is not the row key. The
 * host hears that id; the table's own rows, groups and exports follow it.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, shallowRef } from "vue";

import { EXPORT_CONTROL, EXPORT_MODEL } from "../src/actions/contracts";
import { extendFeature, slotRender } from "../src/adapter";
import { exportCsv } from "../src/export-csv";
import { grouping } from "../src/features/grouping";
import { selection } from "../src/features/headlessFactories";
import type {
  FeatureMountContext,
  TableFeature,
} from "../src/features/tableFeature";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly sku: string;
  readonly team: string;
}
const rows: readonly Row[] = [
  { id: "a", sku: "sku-1", team: "Core" },
  { id: "b", sku: "sku-2", team: "Design" },
  { id: "c", sku: "sku-3", team: "Core" },
];
const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function table(features: readonly TableFeature<Row>[] = []) {
  const changed = vi.fn();
  const data = shallowRef(rows);
  const scope = effectScope();
  stops.push(() => {
    scope.stop();
  });
  const shell = scope.run(() =>
    useDataTableShell<Row>(() => ({
      features: [
        selection<Row>({
          getId: (row) => row.sku,
          onSelectionChange: changed,
        }),
        ...features,
      ],
      data: data.value,
      columns: [{ key: "id" }, { key: "team" }],
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: false,
    }))
  )!;
  const marks = () =>
    shell.desktop.value.rows.map((row) => row.attrs["aria-selected"]);
  return { shell, changed, marks };
}

describe("rows selected by an id of their own", () => {
  it("a row's checkbox selects the row and tells the host its id", () => {
    const { shell, changed, marks } = table();
    const row = shell.desktop.value.rows[1]!;

    row.checkboxAttrs?.onChange();

    expect(changed).toHaveBeenLastCalledWith(["sku-2"]);
    expect(row.checkboxAttrs?.checked).toBe(true);
    expect(marks()).toEqual([false, true, false]);
  });

  it("the header's checkbox marks every row", () => {
    const { shell, changed, marks } = table();

    shell.desktop.value.headerCheckboxAttrs?.onChange();

    expect(changed).toHaveBeenLastCalledWith(["sku-1", "sku-2", "sku-3"]);
    expect(marks()).toEqual([true, true, true]);
  });

  it("tells the assistant which id each row is selected by", () => {
    const { shell } = table();

    const published = shell.runtime.view()?.selection;

    expect(rows.map((row) => published?.getId?.(row))).toEqual([
      "sku-1",
      "sku-2",
      "sku-3",
    ]);
  });

  it("a group's checkbox selects the group's rows", () => {
    const { shell, changed } = table([grouping("team")]);
    const group = () => {
      const slot = shell.desktop.value.bodySlots?.find(
        (each) => each.kind === "group"
      );
      if (slot?.kind !== "group" || !slot.model)
        throw new Error("Missing group row");
      return slot.model;
    };

    group().selection?.toggleGroupLeaves(["a", "c"]);

    expect(changed).toHaveBeenLastCalledWith(["sku-1", "sku-3"]);
    expect([...(group().selection?.selectedIds ?? [])]).toEqual(["a", "c"]);
  });

  it("a selection a feature asks for by row key tells the host its ids", () => {
    let byKey: FeatureMountContext<Row>["rowSelection"];
    const { changed, marks } = table([
      {
        id: "selects-by-key",
        mount: (context) => {
          byKey = context.rowSelection;
        },
      },
    ]);
    const selected = () => {
      const current = byKey?.value;
      if (!current) throw new Error("The feature was handed no selection");
      return current;
    };

    selected().replace(["a", "c"]);
    expect(changed).toHaveBeenLastCalledWith(["sku-1", "sku-3"]);
    expect(marks()).toEqual([true, false, true]);
    selected().toggle("a");
    expect(changed).toHaveBeenLastCalledWith(["sku-3"]);
    selected().toggleGroupLeaves(["a", "b"]);
    expect(changed).toHaveBeenLastCalledWith(["sku-3", "sku-1", "sku-2"]);

    // What the table's own controls and a host's slot are handed.
    const state = () => selected().state.value;
    state().replace(["b"]);
    expect(changed).toHaveBeenLastCalledWith(["sku-2"]);
    expect(state().isSelected("b")).toBe(true);
    state().toggle("b");
    expect(changed).toHaveBeenLastCalledWith([]);
    state().replace(["b"]);
    state().replace(undefined);
    expect(marks()).toEqual([false, false, false]);
  });

  it("an export of the selected rows writes those rows", () => {
    const request = vi.fn();
    const { shell } = table([
      extendFeature(exportCsv<Row>({ scope: "selected", request }), [
        slotRender(EXPORT_CONTROL, () => null),
      ]),
    ]);
    shell.desktop.value.rows[2]!.checkboxAttrs?.onChange();

    shell.state.get(EXPORT_MODEL).value?.onExportCsv?.();

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ scope: "selected", rows: [rows[2]] })
    );
  });
});
