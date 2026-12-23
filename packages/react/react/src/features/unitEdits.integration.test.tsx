import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import type { DirtyEdits, EditHistoryHandle } from "../props";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { editHistory, type EditHistoryHandle } from "./edit-history";
import { batchEditing, dirtyIndicators, editing, rowEditing } from "./editing";
import { FeatureProviders } from "./providers";
import { applyTableFeatures, type TableFeature } from "./tableFeature";

/** A row saved as one, and several rows saved together, beside single cells. */
interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name, editable: true },
];

function mount(features: readonly TableFeature<Row>[]) {
  const props = applyTableFeatures({
    features,
    data: ROWS,
    columns,
    rowKey: (r: Row) => r.id,
    urlSync: false,
    forceMobile: false,
  });
  let latest: DataTableShellResult<Row> | undefined;
  function Shell() {
    return (
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => {
          latest = view;
          return null;
        }}
      </DataTableShellView>
    );
  }
  render(
    <FeatureProviders props={props}>
      <Shell />
    </FeatureProviders>
  );
  return () => latest!.tableProps.editing!;
}

type Editing = ReturnType<typeof mount>;

function editRow(table: Editing) {
  act(() => table().rowEditing!.begin(ROWS[0]!, "a"));
  act(() => table().rowEditing!.setDraft("name", "Alicia"));
}
function editBatch(table: Editing) {
  act(() => table().batch!.setDraft(ROWS[0]!, "a", "name", "Alicia"));
}

const UNITS = [
  {
    unit: "row",
    feature: (save: () => unknown) => rowEditing<Row>(save),
    edit: editRow,
    save: (table: Editing) => table().rowEditing!.save(),
  },
  {
    unit: "batch",
    feature: (save: () => unknown) => batchEditing<Row>(save),
    edit: editBatch,
    save: (table: Editing) => table().batch!.saveAll(),
  },
] as const;

describe.each(UNITS)("a $unit save", ({ feature, edit, save }) => {
  it("marks its cells until the host has saved them", async () => {
    let saved: () => void = () => undefined;
    const answer = new Promise<void>((resolve) => {
      saved = resolve;
    });
    const seen: DirtyEdits[] = [];
    const table = mount([
      feature(() => answer),
      dirtyIndicators(),
      {
        id: "observe",
        apply: () => ({
          onDirtyChange: (dirty: DirtyEdits) => seen.push(dirty),
        }),
      },
    ]);
    edit(table);
    act(() => save(table));
    expect(table().dirty?.isDirty("a", "name")).toBe(true);
    expect(seen.at(-1)?.count).toBe(1);

    await act(async () => {
      saved();
      await answer;
    });
    expect(table().dirty?.isDirty("a", "name")).toBe(false);
    expect(seen.at(-1)?.count).toBe(0);
  });

  it("keeps the marks of a save the host refused", async () => {
    const table = mount([
      feature(() => Promise.reject(new Error("offline"))),
      dirtyIndicators(),
    ]);
    edit(table);
    await act(async () => {
      save(table);
      await Promise.resolve();
    });
    expect(table().dirty?.isDirty("a", "name")).toBe(true);
  });

  it("is one step for undo, sent back through the cell channel", async () => {
    const onCellEdit = vi.fn();
    let history: EditHistoryHandle | undefined;
    const table = mount([
      editing<Row>(onCellEdit),
      feature(() => undefined),
      editHistory({
        onChange: (next) => {
          history = next;
        },
      }),
    ]);
    edit(table);
    expect(history?.canUndo).toBe(false);
    await act(async () => {
      save(table);
      await Promise.resolve();
    });
    expect(history?.canUndo).toBe(true);

    act(() => {
      history!.undo();
    });
    expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
      ROWS[0],
      "name",
      "Alice"
    );
  });

  it("offers no undo when nothing could send it back", async () => {
    let history: EditHistoryHandle | undefined;
    const table = mount([
      feature(() => undefined),
      editHistory({
        onChange: (next) => {
          history = next;
        },
      }),
    ]);
    edit(table);
    await act(async () => {
      save(table);
      await Promise.resolve();
    });
    expect(history?.canUndo).toBe(false);
  });
});
