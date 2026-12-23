/**
 * "Select all matching" is offered where the source can answer for the rows
 * past the page: it holds them, or its server counted them.
 */
import { describe, expect, it } from "vitest";
import { effectScope } from "vue";

import { selection } from "../src/features/headlessFactories";
import { useServerData } from "../src/source/useServerData";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
}
const rows: readonly Row[] = [{ id: "a" }, { id: "b" }];

function selected(total: number) {
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>({
      source: useServerData({ rows, total, urlSync: false }),
      columns: [{ key: "id" }],
      rowKey: (row) => row.id,
      forceMobile: false,
      features: [selection()],
    })
  )!;
  shell.selection.value?.toggleAll();
  shell.selection.value?.selectAllMatching();
  const { acrossPages, allMatching } = shell.selection.value!.state.value;
  scope.stop();
  return { acrossPages, allMatching };
}

describe("selecting every matching row of a server source", () => {
  it("reaches past the page when the server counted the rows", () => {
    expect(selected(240)).toEqual({ acrossPages: true, allMatching: true });
  });

  it("stays on the page when nothing counted them", () => {
    expect(selected(0)).toEqual({ acrossPages: false, allMatching: false });
  });
});
