/**
 * The `cell` slot draws any column that has no `cell` of its own, so an
 * accessor that answers nothing leaves none of its cells empty: find, copy and
 * the exports still read the row's value.
 */
import { columnText } from "@adapttable/core";
import { afterEach, describe, expect, it } from "vitest";
import {
  type App,
  createApp,
  defineComponent,
  h,
  nextTick,
  type Ref,
  shallowRef,
  type VNodeChild,
} from "vue";

import { type CellContext, type ColumnDef, renderCell } from "../src/columnDef";
import { useDataTable } from "../src/headlessDataTable";
import { useFrontendData } from "../src/source/useFrontendData";

interface Row {
  readonly id: string;
}
const row: Row = { id: "a" };

const apps: App[] = [];
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
});

/** A table whose host gives it a `cell` slot while `drawn` is true. */
function mount(drawn: Ref<boolean>): ColumnDef<Row> {
  const column: ColumnDef<Row> = { key: "id", accessor: () => null };
  const Table = defineComponent({
    setup(_, { slots }) {
      const source = useFrontendData<Row>({
        data: [row],
        columns: [column],
        getRowId: ({ id }) => id,
        urlSync: false,
      });
      const table = useDataTable({
        source,
        columns: [column],
        rowKey: ({ id }) => id,
      });
      return () =>
        table.allColumns.value.map((shown) =>
          renderCell(
            { row, rowIndex: 0, column: shown, value: null },
            slots.cell as
              ((context: CellContext<Row>) => VNodeChild) | undefined
          )
        );
    },
  });
  const app = createApp(() =>
    h(Table, null, drawn.value ? { cell: () => "drawn" } : {})
  );
  app.mount(document.createElement("div"));
  apps.push(app);
  return column;
}

describe("the text of a column whose accessor answers nothing", () => {
  it("is empty while nothing draws its cells", () => {
    expect(columnText(mount(shallowRef(false)), row)).toBe("");
  });

  it("is the row's value while the table's slot draws them", () => {
    expect(columnText(mount(shallowRef(true)), row)).toBe("a");
  });

  it("is the row's value once such a slot is added", async () => {
    const drawn = shallowRef(false);
    const column = mount(drawn);
    drawn.value = true;
    await nextTick();
    expect(columnText(column, row)).toBe("a");
  });
});
