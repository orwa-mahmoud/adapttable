import { loadEditConflictStore } from "@adapttable/core/binding";
import { formatMultiDraft } from "@adapttable/core/editing";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { batchEditing } from "../features/editing";
import { FeatureProviders } from "../features/providers";
import { applyTableFeatures } from "../features/tableFeature";
import { editableCellTestSlots } from "../internal/chromeTestSlots";
import { useBatchEditing } from "./batchEditing";
import { focusEditorOnMount } from "./editableCellController";
import {
  commitBooleanDraft,
  EditableCellGate,
  editorBusyProps,
  editorValidationProps,
  multiDraftFromSelect,
  stopEditKeys,
} from "./EditableCellGate";
import { useEditConflict } from "./editConflict";
import { useCellSaveState } from "./saveState";
import { useCellEditing } from "./useCellEditing";

// The conflict store loads when an edit first opens; these specs are about
// the question it asks, so it is loaded up front. Core covers the load.
beforeAll(async () => {
  await loadEditConflictStore();
});

interface Person {
  id: string;
  name: string;
}

const ROW: Person = { id: "1", name: "Ada" };
const COLS: ColumnDef<Person>[] = [{ key: "name", editable: true }];

function Harness({
  onCellEdit,
  activation,
}: Readonly<{
  onCellEdit?: (row: Person, key: string, next: unknown) => void;
  activation?: "doubleClick" | "click";
}>) {
  const state = useCellEditing();
  return (
    <EditableCellGate
      slots={editableCellTestSlots}
      editing={onCellEdit ? { onCellEdit, state, activation } : undefined}
      row={ROW}
      column={COLS[0]!}
      rowId="1"
      rows={[ROW]}
      columns={COLS}
      rowKey={(r) => r.id}
      editLabel="Edit cell"
      display={<span>{ROW.name}</span>}
      renderEditor={(ctrl) => (
        <input
          ref={focusEditorOnMount}
          data-adapttable-part="edit-cell-editor"
          aria-label="Edit cell"
          value={ctrl.draft}
          onChange={(event) => ctrl.setDraft(event.target.value)}
          onKeyDown={ctrl.onEditorKeyDown}
          onBlur={ctrl.commitOnBlur}
        />
      )}
    />
  );
}

describe("EditableCellGate", () => {
  it("pass-through when editing is omitted (opt-in DNA)", () => {
    render(<Harness />);
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ada" })
    ).not.toBeInTheDocument();
  });

  it("activates on Enter, commits on Enter in the editor", () => {
    const onCellEdit = vi.fn();
    render(<Harness onCellEdit={onCellEdit} />);
    const activate = screen.getByRole("button", { name: "Ada" });
    act(() => activate.focus());
    fireEvent.keyDown(activate, { key: "Enter" });
    const editor = screen.getByRole("textbox", { name: "Edit cell" });
    fireEvent.change(editor, { target: { value: "Augusta" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(onCellEdit).toHaveBeenCalledWith(ROW, "name", "Augusta");
  });

  it("leaves the keys of a composition to the input method", () => {
    const onCellEdit = vi.fn();
    render(<Harness onCellEdit={onCellEdit} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Ada" }), {
      key: "Enter",
    });
    const editor = screen.getByRole("textbox", { name: "Edit cell" });
    fireEvent.change(editor, { target: { value: "東" } });
    // Enter picks the candidate, Escape drops it; the edit goes on.
    fireEvent.keyDown(editor, { key: "Enter", isComposing: true });
    fireEvent.keyDown(editor, { key: "Escape", isComposing: true });
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(editor).toHaveValue("東");
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROW, "name", "東");
  });

  it("Escape cancels and restores focus to the activate control", () => {
    const onCellEdit = vi.fn();
    render(<Harness onCellEdit={onCellEdit} />);
    const activate = screen.getByRole("button", { name: "Ada" });
    act(() => activate.focus());
    fireEvent.keyDown(activate, { key: "Enter" });
    const editor = screen.getByRole("textbox", { name: "Edit cell" });
    fireEvent.keyDown(editor, { key: "Escape" });
    expect(onCellEdit).not.toHaveBeenCalled();
    act(() => undefined);
    expect(screen.getByRole("button", { name: "Ada" })).toHaveFocus();
  });

  it("begins on double-click and on F2", () => {
    const onCellEdit = vi.fn();
    render(<Harness onCellEdit={onCellEdit} />);
    const activate = screen.getByRole("button", { name: "Ada" });
    fireEvent.doubleClick(activate);
    expect(
      screen.getByRole("textbox", { name: "Edit cell" })
    ).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Edit cell" }), {
      key: "Escape",
    });
    const again = screen.getByRole("button", { name: "Ada" });
    act(() => again.focus());
    fireEvent.keyDown(again, { key: "F2" });
    expect(
      screen.getByRole("textbox", { name: "Edit cell" })
    ).toBeInTheDocument();
  });

  it("keeps a single click for selection unless activation is click", () => {
    const { unmount } = render(<Harness onCellEdit={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(screen.queryByRole("textbox", { name: "Edit cell" })).toBeNull();
    unmount();
    render(<Harness onCellEdit={vi.fn()} activation="click" />);
    fireEvent.click(screen.getByRole("button", { name: "Ada" }));
    expect(
      screen.getByRole("textbox", { name: "Edit cell" })
    ).toBeInTheDocument();
  });

  it("keeps the rest of the opening double-click out of the editor", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    render(<Harness onCellEdit={vi.fn()} activation="click" />);
    fireEvent.click(screen.getByRole("button", { name: "Ada" }), { detail: 1 });
    const editor = screen.getByRole("textbox", { name: "Edit cell" });
    // fireEvent returns false when the event was cancelled.
    expect(fireEvent.mouseDown(editor, { detail: 2 })).toBe(false);
    expect(fireEvent.click(editor, { detail: 2 })).toBe(false);
    expect(fireEvent.mouseDown(editor, { detail: 1 })).toBe(true);
    now.mockReturnValue(1600);
    expect(fireEvent.mouseDown(editor, { detail: 2 })).toBe(true);
    now.mockRestore();
  });

  it("holds the idle cell's geometry while the editor is open", () => {
    const onCellEdit = vi.fn();
    render(<Harness onCellEdit={onCellEdit} />);
    fireEvent.doubleClick(screen.getByRole("button", { name: "Ada" }));
    const editor = screen.getByRole("textbox", { name: "Edit cell" });
    // The kit's idle control stays laid out under the editor, out of sight
    // and out of the accessibility tree, so the column and row keep its size.
    const idle = document.querySelector<HTMLElement>(
      '[data-adapttable-part="edit-cell-activate"]'
    )!;
    expect(idle).toHaveTextContent("Ada");
    const hold = idle.closest<HTMLElement>('[aria-hidden="true"]')!;
    expect(hold).toHaveStyle({ visibility: "hidden" });
    expect(screen.queryByRole("button", { name: "Ada" })).toBeNull();
    // No gesture reaches the held control.
    fireEvent.doubleClick(idle);
    expect(screen.getByRole("textbox", { name: "Edit cell" })).toBe(editor);
    // The editor's layer shares the display's grid cell and adds no width.
    const layer = editor.parentElement!;
    expect(layer).toHaveStyle({ gridRow: "1", gridColumn: "1" });
    expect(layer.style.contain).toBe("inline-size");
    expect(hold.parentElement).toBe(layer.parentElement);
    expect(layer.parentElement).toHaveStyle({ display: "grid" });
    fireEvent.keyDown(editor, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Ada" })).toBeInTheDocument();
    expect(document.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it("stops click propagation on the activate control", () => {
    const onCellEdit = vi.fn();
    const parentClick = vi.fn();
    render(
      <button type="button" onClick={parentClick}>
        <Harness onCellEdit={onCellEdit} />
      </button>
    );
    // The wrapping parent button shares the accessible name (it contains
    // the cell), so target the activate control by its part attribute.
    fireEvent.click(
      document.querySelector('[data-adapttable-part="edit-cell-activate"]')!
    );
    expect(parentClick).not.toHaveBeenCalled();
  });

  it("renders a batch field instead of the activate control", () => {
    const onCellEdit = vi.fn();
    const { result } = renderHook(() => ({
      state: useCellEditing(),
      batch: useBatchEditing<Person>({
        enabled: true,
        columns: COLS,
      }),
    }));
    render(
      <FeatureProviders
        props={applyTableFeatures({ features: [batchEditing(vi.fn())] })}
      >
        <EditableCellGate
          slots={editableCellTestSlots}
          editing={{
            onCellEdit,
            state: result.current.state,
            batch: result.current.batch,
          }}
          row={ROW}
          column={COLS[0]!}
          rowId="1"
          rows={[ROW]}
          columns={COLS}
          rowKey={(r) => r.id}
          editLabel="Edit cell"
          display={<span>{ROW.name}</span>}
          renderEditor={(ctrl) => (
            <input
              aria-label="Edit cell"
              value={ctrl.draft}
              onChange={(event) => ctrl.setDraft(event.target.value)}
            />
          )}
        />
      </FeatureProviders>
    );
    expect(
      document.querySelector('[data-adapttable-part="batch-edit-cell"]')
    ).toBeTruthy();
    expect(
      document.querySelector('[data-adapttable-part="edit-cell-activate"]')
    ).toBeNull();
  });

  it("asks keep-or-take when a live row changes under the editor", () => {
    const onCellEdit = vi.fn();
    const keep = vi.fn();
    const take = vi.fn();
    const live = { id: "1", name: "Ada Updated" };
    const { result } = renderHook(() => ({
      state: useCellEditing(),
      conflict: useEditConflict<Person>(),
    }));
    act(() => {
      result.current.state.begin("1", "name", "Ada");
    });
    act(() => {
      result.current.conflict.reconcile({
        active: { rowId: "1", columnKey: "name" },
        openedRow: ROW,
        draft: "Ada",
        rows: [live],
        columns: COLS,
        rowKey: (row) => row.id,
        keep,
        take,
        policy: "ask",
      });
    });
    render(
      <EditableCellGate
        slots={editableCellTestSlots}
        editing={{
          onCellEdit,
          state: result.current.state,
          conflict: result.current.conflict,
          conflictLabels: {
            message: "This row changed",
            keepMine: "Keep mine",
            takeTheirs: "Take theirs",
            theirsValue: (value) => `Theirs: ${value}`,
          },
        }}
        row={live}
        column={COLS[0]!}
        rowId="1"
        rows={[live]}
        columns={COLS}
        rowKey={(r) => r.id}
        editLabel="Edit cell"
        display={<span>{live.name}</span>}
        renderEditor={(ctrl) => (
          <input
            aria-label="Edit cell"
            value={ctrl.draft}
            onChange={(event) => ctrl.setDraft(event.target.value)}
          />
        )}
      />
    );
    const notice = document.querySelector(
      '[data-adapttable-part="edit-cell-conflict"]'
    );
    const incoming = document.querySelector(
      '[data-adapttable-part="edit-cell-incoming"]'
    );
    expect(notice).toHaveTextContent("This row changed");
    expect(incoming).toHaveTextContent("Theirs: Ada Updated");
    expect(notice?.textContent ?? "").not.toMatch(
      /changedTheirs|editingTheirs/
    );
    expect(incoming).toHaveStyle({ display: "block" });
    const keepMine = document.querySelector(
      '[data-adapttable-part="edit-cell-keep-mine"]'
    )!;
    const down = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });
    keepMine.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(keepMine);
    expect(keep).toHaveBeenCalledWith(live);
  });

  it("takes the incoming value from the conflict notice", () => {
    const onCellEdit = vi.fn();
    const keep = vi.fn();
    const take = vi.fn();
    const live = { id: "1", name: "Ada Updated" };
    const { result } = renderHook(() => ({
      state: useCellEditing(),
      conflict: useEditConflict<Person>(),
    }));
    act(() => {
      result.current.state.begin("1", "name", "Ada");
    });
    act(() => {
      result.current.conflict.reconcile({
        active: { rowId: "1", columnKey: "name" },
        openedRow: ROW,
        draft: "Ada",
        rows: [live],
        columns: COLS,
        rowKey: (row) => row.id,
        keep,
        take,
        policy: "ask",
      });
    });
    render(
      <EditableCellGate
        slots={editableCellTestSlots}
        editing={{
          onCellEdit,
          state: result.current.state,
          conflict: result.current.conflict,
          conflictLabels: {
            message: "This row changed",
            keepMine: "Keep mine",
            takeTheirs: "Take theirs",
            theirsValue: (value) => `Theirs: ${value}`,
          },
        }}
        row={live}
        column={COLS[0]!}
        rowId="1"
        rows={[live]}
        columns={COLS}
        rowKey={(r) => r.id}
        editLabel="Edit cell"
        display={<span>{live.name}</span>}
        renderEditor={(ctrl) => (
          <input
            aria-label="Edit cell"
            value={ctrl.draft}
            onChange={(event) => ctrl.setDraft(event.target.value)}
          />
        )}
      />
    );
    fireEvent.click(
      document.querySelector('[data-adapttable-part="edit-cell-take-theirs"]')!
    );
    expect(take).toHaveBeenCalledWith(live, "Ada Updated");
  });

  it("offers undo on a failed save when the host can roll back", async () => {
    const onRollback = vi.fn();
    function RollbackHarness() {
      const state = useCellEditing();
      const saving = useCellSaveState<Person>({ onRollback });
      return (
        <EditableCellGate
          slots={editableCellTestSlots}
          editing={{
            onCellEdit: () => Promise.reject(new Error("Conflict")),
            state,
            saving,
          }}
          row={ROW}
          column={COLS[0]!}
          rowId="1"
          rows={[ROW]}
          columns={COLS}
          rowKey={(r) => r.id}
          editLabel="Edit cell"
          undoLabel="Undo"
          display={<span>{ROW.name}</span>}
          renderEditor={(ctrl) => (
            <input
              ref={focusEditorOnMount}
              aria-label="Edit cell"
              value={ctrl.draft}
              onChange={(event) => ctrl.setDraft(event.target.value)}
              onKeyDown={ctrl.onEditorKeyDown}
            />
          )}
        />
      );
    }
    render(<RollbackHarness />);
    const activate = screen.getByRole("button", { name: "Ada" });
    act(() => activate.focus());
    fireEvent.keyDown(activate, { key: "Enter" });
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("textbox", { name: "Edit cell" }), {
        key: "Enter",
      });
      await Promise.resolve();
    });
    fireEvent.click(
      document.querySelector('[data-adapttable-part="edit-cell-rollback"]')!
    );
    expect(onRollback).toHaveBeenCalledWith(ROW, "name");
  });
});

describe("focusEditorOnMount", () => {
  it("focuses a focusable node", () => {
    const focus = vi.fn();
    focusEditorOnMount({ focus });
    expect(focus).toHaveBeenCalledTimes(1);
    focusEditorOnMount(null);
  });
});

describe("editorValidationProps / editorBusyProps", () => {
  const base = {
    draft: "Ada",
    setDraft: () => undefined,
    onEditorKeyDown: () => undefined,
    commitOnBlur: () => undefined,
    editor: "text" as const,
    selectOptions: [],
    validating: false,
    errorId: "err-1",
    focusRef: () => undefined,
  };

  it("marks a conflict on both spreads", () => {
    const ctrl = { ...base, conflict: true, error: "This row changed" };
    expect(editorValidationProps(ctrl)["data-conflict"]).toBe("");
    expect(editorValidationProps(ctrl)["aria-describedby"]).toBe("err-1");
    expect(editorBusyProps(ctrl)["data-conflict"]).toBe("");
    expect(editorBusyProps(ctrl)["aria-describedby"]).toBe("err-1");
  });

  it("stays empty while the value is fine", () => {
    expect(editorValidationProps(base)["data-conflict"]).toBeUndefined();
    expect(editorBusyProps(base)["data-conflict"]).toBeUndefined();
    expect(editorBusyProps(base)["aria-busy"]).toBeUndefined();
    // A missing key, not `undefined`: spreading `aria-describedby: undefined`
    // onto MUI's input wipes the helperText description.
    expect(editorBusyProps(base)).not.toHaveProperty("aria-describedby");
  });
});

describe("commitBooleanDraft / multiDraftFromSelect", () => {
  it("writes the boolean draft and commits in the same gesture", () => {
    const setDraft = vi.fn();
    const commitOnBlur = vi.fn();
    commitBooleanDraft({ ...baseCtrl(), setDraft, commitOnBlur }, true);
    expect(setDraft).toHaveBeenCalledExactlyOnceWith("true");
    expect(commitOnBlur).toHaveBeenCalledOnce();
  });

  it("reads the selected options from a native multi select", () => {
    const select = document.createElement("select");
    select.multiple = true;
    select.innerHTML =
      '<option value="a" selected>A</option><option value="b" selected>B</option>';
    expect(multiDraftFromSelect(select)).toBe(formatMultiDraft(["a", "b"]));
  });
});

function baseCtrl() {
  return {
    draft: "",
    setDraft: vi.fn(),
    onEditorKeyDown: vi.fn(),
    commitOnBlur: vi.fn(),
    editor: "text" as const,
    selectOptions: [],
    validating: false,
    errorId: "err-1",
    focusRef: () => undefined,
  };
}

/**
 * Enter, Escape and Tab mean something to both an open editor and the grid
 * around it. The editor is where the user is typing, so it wins — and the table
 * must never see the press. Every other key has to keep travelling, or the
 * table's own shortcuts stop working while a cell is open.
 */
describe("stopEditKeys", () => {
  const press = (key: string) => {
    const stopPropagation = vi.fn();
    stopEditKeys({ key, stopPropagation });
    return stopPropagation;
  };

  it.each(["Enter", "Escape", "Tab"])("keeps %s inside the editor", (key) => {
    expect(press(key)).toHaveBeenCalledOnce();
  });

  it.each(["a", "ArrowDown", "ArrowRight", "Home", "End", "PageDown", " "])(
    "lets %s reach the table",
    (key) => {
      expect(press(key)).not.toHaveBeenCalled();
    }
  );
});
