/**
 * Undo is a replay through the host's own channel, one gesture at a time.
 */
import { describe, expect, it, vi } from "vitest";

import {
  createEditHistory,
  editHistoryView,
  readCellValue,
  recordingCellEdit,
  resolveEditHistory,
} from "./editHistory";
import { asBatchGesture, asGesture } from "./editingController";

interface Person {
  id: string;
  name: string;
}

const ADA: Person = { id: "1", name: "Ada" };
const COLUMNS = [{ key: "name" }];

function setup(enabled = true, depth?: number) {
  const onCellEdit = vi.fn();
  const history = createEditHistory<Person>({
    enabled,
    depth,
    columns: COLUMNS,
    onCellEdit,
  });
  const view = () => editHistoryView(history, history.getSnapshot(), enabled);
  return { history, onCellEdit, view };
}

describe("createEditHistory", () => {
  it("records nothing while it is off", () => {
    const { history, view } = setup(false);
    history.record([{ row: ADA, columnKey: "name", value: "Augusta" }]);
    expect(view()).toMatchObject({
      enabled: false,
      canUndo: false,
      canRedo: false,
    });
    expect(history.undo()).toBe(0);
  });

  it("replays the previous value back through the host, then forwards", () => {
    const { history, onCellEdit, view } = setup();
    history.record([{ row: ADA, columnKey: "name", value: "Augusta" }]);
    expect(view().canUndo).toBe(true);
    expect(view().undo()).toBe(1);
    expect(onCellEdit).toHaveBeenLastCalledWith(ADA, "name", "Ada");
    expect(view().canRedo).toBe(true);
    expect(view().redo()).toBe(1);
    expect(onCellEdit).toHaveBeenLastCalledWith(ADA, "name", "Augusta");
    expect(history.redo()).toBe(0);
  });

  it("skips an empty gesture, and a column it cannot read", () => {
    const { history, onCellEdit, view } = setup();
    history.record([]);
    expect(view().canUndo).toBe(false);
    history.record([{ row: ADA, columnKey: "missing", value: 1 }]);
    // The gesture is kept for redo, but nothing is known to put back.
    expect(history.undo()).toBe(0);
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it("forgets the oldest gesture past its depth, and forgets all on clear", () => {
    const { history, view } = setup(true, 1);
    history.record([{ row: ADA, columnKey: "name", value: "B" }]);
    history.record([{ row: ADA, columnKey: "name", value: "C" }]);
    expect(history.undo()).toBe(1);
    expect(view().canUndo).toBe(false);
    view().clear();
    expect(view().canRedo).toBe(false);
  });

  it("reads its options at the moment it acts", () => {
    const { history, onCellEdit } = setup(false);
    history.configure({ enabled: true, columns: COLUMNS, onCellEdit });
    history.record([{ row: ADA, columnKey: "name", value: "B" }]);
    expect(history.undo()).toBe(1);
  });

  it.each(["disabled", "without a write handler"] as const)(
    "does not consume or replay history while %s",
    (mode) => {
      const { history, onCellEdit } = setup();
      history.record([{ row: ADA, columnKey: "name", value: "B" }]);
      const pause = () =>
        history.configure({
          enabled: mode !== "disabled",
          columns: COLUMNS,
          onCellEdit: mode === "disabled" ? onCellEdit : undefined,
        });
      const resume = () =>
        history.configure({
          enabled: true,
          columns: COLUMNS,
          onCellEdit,
        });

      pause();
      expect(history.undo()).toBe(0);
      expect(history.getSnapshot().past).toBe(1);
      expect(onCellEdit).not.toHaveBeenCalled();
      resume();
      expect(history.undo()).toBe(1);
      onCellEdit.mockClear();

      pause();
      expect(history.redo()).toBe(0);
      expect(history.getSnapshot().future).toBe(1);
      expect(onCellEdit).not.toHaveBeenCalled();
      resume();
      expect(history.redo()).toBe(1);
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ADA, "name", "B");
    }
  );
});

describe("resolveEditHistory", () => {
  it("arms on true or an options object, with the depth it names", () => {
    expect(resolveEditHistory(undefined)).toEqual({
      enabled: false,
      depth: undefined,
    });
    expect(resolveEditHistory(false).enabled).toBe(false);
    expect(resolveEditHistory(true)).toEqual({
      enabled: true,
      depth: undefined,
    });
    expect(resolveEditHistory({ depth: 5 })).toEqual({
      enabled: true,
      depth: 5,
    });
  });
});

describe("recordingCellEdit", () => {
  it.each(["throw", "reject"] as const)(
    "preserves redo when a host save fails by %s",
    async (failure) => {
      const { history } = setup();
      history.record([{ row: ADA, columnKey: "name", value: "B" }]);
      history.undo();
      const error = new Error("Save rejected");
      const apply = () => {
        if (failure === "throw") throw error;
        return Promise.reject(error);
      };
      const channel = recordingCellEdit<Person>(apply, history.record)!;
      if (failure === "throw")
        expect(() => channel(ADA, "name", "C")).toThrow(error);
      else await expect(channel(ADA, "name", "C")).rejects.toBe(error);
      expect(history.getSnapshot()).toEqual({ past: 0, future: 1 });
    }
  );

  it("captures the previous value before an in-place host edit and waits for success", async () => {
    const row = { ...ADA };
    const { history, onCellEdit } = setup();
    let accept!: () => void;
    const channel = recordingCellEdit<Person>((person, _key, value) => {
      person.name = String(value);
      return new Promise<void>((resolve) => {
        accept = resolve;
      });
    }, history.record)!;
    const saved = channel(row, "name", "B");
    expect(history.getSnapshot().past).toBe(0);
    accept();
    await saved;
    expect(history.undo()).toBe(1);
    expect(onCellEdit).toHaveBeenCalledWith(row, "name", "Ada");
  });

  it.each(["clear", "disable"] as const)(
    "does not revive pending history after %s",
    async (mode) => {
      const { history, onCellEdit } = setup();
      let accept!: () => void;
      const channel = recordingCellEdit<Person>(
        () =>
          new Promise<void>((resolve) => {
            accept = resolve;
          }),
        history.record
      )!;
      const saved = channel(ADA, "name", "B");
      if (mode === "clear") history.clear();
      else {
        history.configure({ enabled: false, columns: COLUMNS, onCellEdit });
        history.configure({ enabled: true, columns: COLUMNS, onCellEdit });
      }
      accept();
      await saved;
      expect(history.getSnapshot()).toEqual({ past: 0, future: 0 });
    }
  );

  it("keeps failed paste and batch saves out of history", async () => {
    const { history } = setup();
    const error = new Error("Rejected gesture");
    const apply = () => Promise.reject(error);
    const paste = asGesture<Person>(() => {
      throw error;
    }, history.record)!;
    const batch = asBatchGesture<Person>(apply, history.record)!;
    expect(() => paste([{ row: ADA, columnKey: "name", value: "B" }])).toThrow(
      error
    );
    await expect(
      batch([{ row: ADA, rowId: ADA.id, patch: { name: "C" } }])
    ).rejects.toBe(error);
    expect(history.getSnapshot()).toEqual({ past: 0, future: 0 });
  });

  it("is absent without a channel", () => {
    expect(recordingCellEdit(undefined, vi.fn())).toBeUndefined();
  });

  it("records a one-cell gesture and hands back what the host returned", () => {
    const record = vi.fn();
    const saved = Promise.resolve();
    const channel = recordingCellEdit<Person>(() => saved, record);
    expect(channel?.(ADA, "name", "B")).toBe(saved);
    expect(record).toHaveBeenCalledWith([
      { row: ADA, columnKey: "name", value: "B" },
    ]);
  });
});

describe("readCellValue", () => {
  const row = { id: "1", budget: 1200, due: new Date(2026, 0, 5), note: null };

  it("reads an edit seed back into the type an edit commits", () => {
    const editValue = () => "1200";
    expect(
      readCellValue(row, { key: "budget", editValue, parseValue: Number })
    ).toBe(1200);
    expect(
      readCellValue(row, {
        key: "budget",
        editable: true,
        editor: "number",
        editValue,
      })
    ).toBe(1200);
    expect(readCellValue(row, { key: "budget", editValue })).toBe("1200");
  });

  it("keeps the precision an edit seed rounds away", () => {
    const price = { price: 1.234 };
    const onCellEdit = vi.fn();
    const history = createEditHistory<typeof price>({
      enabled: true,
      columns: [
        {
          key: "price",
          editValue: (r) => r.price.toFixed(2),
          parseValue: Number,
        },
      ],
      onCellEdit,
    });
    history.record([{ row: price, columnKey: "price", value: 5 }]);
    history.undo();
    expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(price, "price", 1.234);
  });

  it("gives the draft when it reads another field", () => {
    const person = { name: "Ada Lovelace", nick: "Ada" };
    expect(
      readCellValue(person, { key: "name", editValue: (r) => r.nick })
    ).toBe("Ada");
  });

  it("gives the edited unit when the field stores another", () => {
    // Stored in cents, edited in euros: 1200 back would be saved as 120000.
    expect(
      readCellValue(row, {
        key: "budget",
        editValue: (r) => (r.budget / 100).toFixed(2),
        parseValue: Number,
      })
    ).toBe(12);
  });

  it("gives the draft when the field cannot hold a committed value", () => {
    expect(
      readCellValue(row, {
        key: "due",
        editValue: (r) => String(r.due.getFullYear()),
        parseValue: (draft) => ({ year: draft }),
      })
    ).toEqual({ year: "2026" });
  });

  it("puts back the stored field, not the value the column sorts by", () => {
    expect(
      readCellValue(row, { key: "due", sortValue: (r) => r.due.getTime() })
    ).toBe(row.due);
  });

  it("falls back to sortValue for a column with no field", () => {
    expect(readCellValue(row, { key: "computed", sortValue: () => 7 })).toBe(7);
  });

  it("keeps an empty field empty", () => {
    expect(
      readCellValue(row, {
        key: "note",
        editValue: () => "",
        parseValue: Number,
      })
    ).toBeNull();
  });

  it("keeps a seed that is not text", () => {
    expect(readCellValue(row, { key: "budget", editValue: () => 5 })).toBe(5);
  });

  it("does not let a parser that refuses the old value stop the edit", () => {
    expect(
      readCellValue(row, {
        key: "budget",
        editValue: () => "old",
        parseValue: () => {
          throw new Error("Unreadable");
        },
      })
    ).toBe(1200);
  });
});
