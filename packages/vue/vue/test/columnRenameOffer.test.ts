/** A column is renamed where the host takes the new name, and only there. */
import { describe, expect, it, vi } from "vitest";
import { effectScope, h, type VNodeChild } from "vue";

import { extendFeature, slotRender } from "../src/adapter";
import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  type ColumnMenuSlotProps,
} from "../src/columns/columnMenuContracts";
import { columnMenu } from "../src/features/columnMenu";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
}

function offered(onRename?: (key: string, name: string) => void) {
  let menu: ColumnMenuSlotProps<never> | undefined;
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>({
      data: [{ id: "a" }],
      columns: [{ key: "id", header: "Id", renameable: true }],
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: false,
      features: [
        extendFeature(columnMenu({ onRename }), [
          slotRender(COLUMN_MENU, (props): VNodeChild => {
            menu = props;
            return h("i");
          }),
          slotRender(COLUMN_HEADER_RENAME, () => h("i")),
        ]),
      ],
    })
  )!;
  shell.renderToolbarExtras();
  const header = shell.desktop.value.headers[0]!;
  return { header: header.rename, menu: () => menu, stop: () => scope.stop() };
}

describe("renaming a column", () => {
  it("is not offered without a host callback", () => {
    const made = offered();
    expect(made.header).toBeUndefined();
    expect(made.menu()?.onRenameColumn).toBeUndefined();
    made.stop();
  });

  it("is offered, and tells the host, with one", () => {
    const renamed = vi.fn();
    const made = offered(renamed);
    expect(made.header).toBeTypeOf("function");
    made.menu()?.onRenameColumn?.("id", "Number");
    expect(renamed).toHaveBeenCalledWith("id", "Number");
    made.stop();
  });
});
