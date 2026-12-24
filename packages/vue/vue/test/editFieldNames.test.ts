import { slotRender } from "@adapttable/core/binding";
import { expect, it } from "vitest";
import { effectScope, h, nextTick } from "vue";

import {
  batchEditBarSlotKey,
  batchEditing,
  editableCellSlotKey,
  rowEditActionsSlotKey,
  rowEditing,
} from "../src/editing";
import { extendFeature, type TableFeature } from "../src/features/tableFeature";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly name: string;
  readonly price: number;
}
const row: Row = { id: "a", name: "Ada", price: 3 };

/** The accessible names the first row's fields are drawn with. */
function table(feature: TableFeature<Row>) {
  const names = new Map<string, string>();
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>({
      data: [row],
      columns: [
        { key: "name", header: "Name", editable: true },
        { key: "price", header: "Price", editable: true },
      ],
      rowKey: (item) => item.id,
      urlSync: false,
      features: [
        extendFeature(feature, [
          slotRender(editableCellSlotKey<Row>(), (props) => {
            names.set(props.column.key, props.editLabel);
            return h("span");
          }),
          slotRender(rowEditActionsSlotKey<Row>(), () => h("span")),
          slotRender(batchEditBarSlotKey<Row>(), () => h("span")),
        ]),
      ],
    })
  );
  if (!shell) throw new Error("Missing shell");
  return {
    shell,
    fields: () => {
      names.clear();
      for (const cell of shell.desktop.value.rows[0]?.cells ?? [])
        cell.render?.("value");
      return Object.fromEntries(names);
    },
    stop: () => scope.stop(),
  };
}

it("names each field of an open row after its column", async () => {
  const { shell, fields, stop } = table(rowEditing<Row>(() => undefined));
  expect(fields()).toEqual({ name: "Edit cell", price: "Edit cell" });
  shell.editing.value?.rowEditing?.begin(row, "a");
  await nextTick();
  expect(fields()).toEqual({
    name: "Edit cell: Name",
    price: "Edit cell: Price",
  });
  stop();
});

it("names each field of a batch after its column", () => {
  const { fields, stop } = table(batchEditing<Row>(() => undefined));
  expect(fields()).toEqual({
    name: "Edit cell: Name",
    price: "Edit cell: Price",
  });
  stop();
});
