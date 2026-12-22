/**
 * Two rows that share an id are a host mistake. The table names the first of
 * them wherever it names a row's position.
 */
import { expect, it } from "vitest";
import { effectScope, nextTick, shallowRef } from "vue";

import { rowPinning } from "../src/features/rowPinning";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}
const ROWS: readonly Row[] = [
  { id: "z", code: "1", name: "Zoe" },
  { id: "a", code: "2", name: "First" },
  { id: "a", code: "3", name: "Second" },
];

it("points a pinned row at the first of two rows that share its id, and follows a new row key", async () => {
  const byCode = shallowRef(false);
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>(() => ({
      data: ROWS,
      columns: [{ key: "name" }],
      rowKey: byCode.value ? (row) => row.code : (row) => row.id,
      features: [rowPinning({ pinnedRowIds: { top: ["a", "3"], bottom: [] } })],
      urlSync: false,
    }))
  );
  if (!shell) throw new Error("missing shell");
  const pinned = () => {
    const row = shell.bodyRows.value[0];
    return [row?.row.name, row?.index];
  };
  expect(pinned()).toEqual(["First", 1]);
  byCode.value = true;
  await nextTick();
  expect(pinned()).toEqual(["Second", 2]);
  scope.stop();
});
