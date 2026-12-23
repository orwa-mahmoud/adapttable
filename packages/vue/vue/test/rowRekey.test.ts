/**
 * A rekey moves everything a Vue table keeps by row id: the selection, the
 * pinned rows, the open details and an open editor follow the row to its new
 * id in the change that rekeyed it.
 */
import { applyRowPatches, rekeyRow, updateRow } from "@adapttable/core";
import { slotRender } from "@adapttable/core/binding";
import { describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  type MaybeRefOrGetter,
  nextTick,
  reactive,
  shallowRef,
} from "vue";

import {
  batchEditBarSlotKey,
  batchEditing,
  dirtyIndicators,
  editableCellSlotKey,
  editHistory,
  editing,
} from "../src/editing";
import { selection } from "../src/features/headlessFactories";
import { rowDetail } from "../src/features/rowDetail";
import { rowPinning } from "../src/features/rowPinning";
import { extendFeature, type TableFeature } from "../src/features/tableFeature";
import { rowDetailModelKey } from "../src/hierarchy/models";
import {
  editHistoryModelKey,
  rowPinningModelKey,
} from "../src/layout/modelChannels";
import { useFrontendData } from "../src/source/useFrontendData";
import { useServerData } from "../src/source/useServerData";
import {
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly name: string;
}

const rowKey = (row: Row): string => row.id;
const ROWS: readonly Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
const columns = [{ key: "name", header: "Name", editable: true }] as const;

function mount(
  extra: {
    readonly selectedIds?: MaybeRefOrGetter<readonly string[]>;
    readonly onSelectionChange?: (ids: string[]) => void;
    readonly from?: "data" | "server" | "frontend";
  } = {},
  features: readonly TableFeature<Row>[] = []
) {
  const { from = "data", ...selected } = extra;
  const data = shallowRef<readonly Row[]>(ROWS);
  let shell: UseDataTableShellResult<Row> | undefined;
  const element = document.createElement("div");
  document.body.append(element);
  const app = createApp(
    defineComponent({
      setup() {
        const options = {
          columns,
          rowKey,
          urlSync: false,
          features: [selection(selected), ...features],
        };
        if (from === "data")
          shell = useDataTableShell<Row>(() => ({
            ...options,
            data: data.value,
          }));
        else
          shell = useDataTableShell<Row>({
            ...options,
            source:
              from === "server"
                ? useServerData({ rows: data, total: 40, urlSync: false })
                : useFrontendData({ data, columns, urlSync: false }),
          });
        return () => h("div");
      },
    })
  );
  app.mount(element);
  if (!shell) throw new Error("shell not created");
  return {
    shell,
    show: async (rows: readonly Row[]) => {
      data.value = rows;
      await nextTick();
    },
    unmount: () => {
      app.unmount();
      element.remove();
    },
  };
}

describe("a rekeyed row in a Vue table", () => {
  it("keeps its selection, pin and open detail under its new id", async () => {
    const table = mount({}, [rowPinning(), rowDetail<Row>(() => null)]);
    const { shell } = table;
    shell.selection.value?.toggle("a");
    shell.state.get(rowPinningModelKey<Row>()).value?.pin("a", "top");
    shell.state.get(rowDetailModelKey<Row>()).value?.expansion.toggle("a");
    await nextTick();
    await table.show(
      applyRowPatches(
        ROWS,
        [
          rekeyRow<Row>("a", { id: "a2" }),
          updateRow<Row>("a2", { name: "Al" }),
        ],
        rowKey
      )
    );
    expect(shell.selection.value?.isSelected("a2")).toBe(true);
    expect(shell.selection.value?.isSelected("a")).toBe(false);
    const pins = shell.state.get(rowPinningModelKey<Row>()).value;
    expect(pins?.sideOf("a2")).toBe("top");
    expect(pins?.sideOf("a")).toBeUndefined();
    expect(
      shell.state
        .get(rowDetailModelKey<Row>())
        .value?.expansion.isExpanded("a2")
    ).toBe(true);
    table.unmount();
  });

  it.each(["server", "frontend"] as const)(
    "keeps its selection, pin and open detail in a %s source the host built",
    async (from) => {
      const table = mount({ from }, [rowPinning(), rowDetail<Row>(() => null)]);
      const { shell } = table;
      shell.selection.value?.toggle("a");
      shell.state.get(rowPinningModelKey<Row>()).value?.pin("a", "top");
      shell.state.get(rowDetailModelKey<Row>()).value?.expansion.toggle("a");
      await table.show(
        applyRowPatches(ROWS, [rekeyRow<Row>("a", { id: "a2" })], rowKey)
      );
      expect([...(shell.selection.value?.selectedIds.value ?? [])]).toEqual([
        "a2",
      ]);
      expect(
        shell.state.get(rowPinningModelKey<Row>()).value?.sideOf("a2")
      ).toBe("top");
      expect(
        shell.state
          .get(rowDetailModelKey<Row>())
          .value?.expansion.isExpanded("a2")
      ).toBe(true);
      table.unmount();
    }
  );

  it("leaves every matching row selected when one gets a new id", async () => {
    const table = mount();
    const { shell } = table;
    shell.selection.value?.toggleAll();
    shell.selection.value?.selectAllMatching();
    await table.show(
      applyRowPatches(ROWS, [rekeyRow<Row>("a", { id: "a2" })], rowKey)
    );
    expect(shell.selection.value?.allMatching.value).toBe(true);
    expect(shell.selection.value?.isSelected("a2")).toBe(true);
    table.unmount();
  });

  it("leaves every matching row selected when the host moves the id", async () => {
    const selectedIds = shallowRef<readonly string[]>(["a", "b"]);
    const onSelectionChange = vi.fn((ids: string[]) => {
      selectedIds.value = ids;
    });
    const table = mount({ selectedIds, onSelectionChange });
    const { shell } = table;
    shell.selection.value?.selectAllMatching();
    await table.show(
      applyRowPatches(ROWS, [rekeyRow<Row>("a", { id: "a2" })], rowKey)
    );
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a2", "b"]);
    expect(shell.selection.value?.allMatching.value).toBe(true);
    // Ids the host sets itself take the place of the broad choice.
    selectedIds.value = ["b"];
    expect(shell.selection.value?.allMatching.value).toBe(false);
    table.unmount();
  });

  it("asks a host that holds the selection to move it", async () => {
    const onSelectionChange = vi.fn();
    const table = mount({ selectedIds: ["b"], onSelectionChange });
    await table.show(
      applyRowPatches(ROWS, [rekeyRow<Row>("b", { id: "b2" })], rowKey)
    );
    expect(onSelectionChange).toHaveBeenLastCalledWith(["b2"]);
    table.unmount();
  });

  it("keeps an open cell editor, its draft and its dirty mark", async () => {
    const table = mount({}, [
      extendFeature(
        editing<Row>(() => undefined, { onDirtyChange: () => undefined }),
        [slotRender(editableCellSlotKey<Row>(), () => h("span"))]
      ),
      dirtyIndicators(),
    ]);
    const edit = () => table.shell.editing.value;
    edit()?.state.begin("a", "name", "Ada", ROWS[0]);
    edit()?.state.setDraft("Typed");
    edit()?.dirty?.mark("a", "name");
    await nextTick();
    expect(edit()?.dirty?.isDirty("a", "name")).toBe(true);
    await table.show(
      applyRowPatches(ROWS, [rekeyRow<Row>("a", { id: "a2" })], rowKey)
    );
    expect(edit()?.state.active).toEqual({ rowId: "a2", columnKey: "name" });
    expect(edit()?.state.draft).toBe("Typed");
    expect(edit()?.dirty?.isDirty("a2", "name")).toBe(true);
    table.unmount();
  });

  it("undoes an edit under the row's new id", async () => {
    const save = vi.fn();
    const table = mount({}, [
      extendFeature(editing<Row>(save), [
        slotRender(editableCellSlotKey<Row>(), () => h("span")),
      ]),
      editHistory(),
    ]);
    const history = () =>
      table.shell.state.get(editHistoryModelKey<Row>()).value;
    history()?.record([{ row: ROWS[0]!, columnKey: "name", value: "Al" }]);
    await table.show(
      applyRowPatches(
        ROWS,
        [
          rekeyRow<Row>("a", { id: "a2" }),
          updateRow<Row>("a2", { name: "Al" }),
        ],
        rowKey
      )
    );
    expect(history()?.undo()).toBe(1);
    expect(save).toHaveBeenCalledExactlyOnceWith(
      { id: "a2", name: "Al" },
      "name",
      "Ada"
    );
    table.unmount();
  });

  it("settles a batch save whose row got its new id while it was saving", async () => {
    const saves: (() => void)[] = [];
    const table = mount({}, [
      extendFeature(
        batchEditing<Row>(
          () => new Promise<void>((resolve) => saves.push(resolve))
        ),
        [
          slotRender(editableCellSlotKey<Row>(), () => h("span")),
          slotRender(batchEditBarSlotKey<Row>(), () => h("div")),
        ]
      ),
      dirtyIndicators(),
    ]);
    const edit = () => table.shell.editing.value;
    edit()?.batch?.setDraft(ROWS[0]!, "a", "name", "Typed");
    edit()?.batch?.saveAll();
    await nextTick();
    expect(edit()?.batch?.commit?.phase).toBe("saving");
    expect(edit()?.dirty?.isDirty("a", "name")).toBe(true);
    await table.show(
      applyRowPatches(ROWS, [rekeyRow<Row>("a", { id: "a2" })], rowKey)
    );
    expect(edit()?.dirty?.isDirty("a2", "name")).toBe(true);
    for (const save of saves) save();
    await new Promise((resolve) => setTimeout(resolve));
    expect(edit()?.dirty?.isDirty("a2", "name")).toBe(false);
    table.unmount();
  });

  it("leaves the state alone for new data that is not a patch of the old", async () => {
    const table = mount();
    table.shell.selection.value?.toggle("a");
    await table.show([{ id: "a2", name: "Ada" }, ROWS[1]!]);
    expect(table.shell.selection.value?.isSelected("a2")).toBe(false);
    table.unmount();
  });

  it("draws a row under its new id when the host changes the id in place", async () => {
    const table = mount();
    const row = reactive({ id: "a", name: "Ada" });
    await table.show([row, ROWS[1]!]);
    expect(table.shell.desktop.value.rows[0]?.key).toBe("a");
    row.id = "a2";
    await nextTick();
    const drawn = table.shell.desktop.value.rows[0];
    expect(drawn?.key).toBe("a2");
    drawn?.checkboxAttrs?.onChange();
    expect(table.shell.selection.value?.isSelected("a2")).toBe(true);
    table.unmount();
  });
});
