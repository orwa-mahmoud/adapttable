/**
 * Pasting a spreadsheet's clipboard into the table.
 *
 * Paste is not its own commit path: it produces the same edits an inline edit
 * produces, so whatever later wraps that path — validation, async saves,
 * conflict handling — applies to a paste without paste knowing. These check the
 * parsing a spreadsheet actually writes, and the limits a paste must respect.
 */
import { describe, expect, it, vi } from "vitest";

import type { ColumnModel } from "../contracts/columns";
import {
  cellPasteHandler,
  parseClipboardTable,
  pasteRangeEdits,
} from "./pasteRange";

interface Row {
  id: string;
  name: string;
  budget: number;
}
const ROWS: Row[] = [
  { id: "1", name: "Ada", budget: 10 },
  { id: "2", name: "Linus", budget: 20 },
  { id: "3", name: "Grace", budget: 30 },
];
const COLUMNS: ColumnModel<Row>[] = [
  { key: "name", header: "Name", editable: true },
  {
    key: "budget",
    header: "Budget",
    editable: true,
    parseValue: (draft) => Number(draft),
  },
];
const at = (row: number, col: number) => ({
  anchor: { row, col },
  head: { row, col },
});

describe("parseClipboardTable", () => {
  it("splits tabs into cells and newlines into rows", () => {
    expect(parseClipboardTable("a\tb\nc\td")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("keeps a quoted field's tabs and newlines intact", () => {
    // A spreadsheet writes `"a\tb"` for a cell containing a tab; splitting
    // naively would make it two cells and shift every column after it.
    expect(parseClipboardTable('"a\tb"\tc')).toEqual([["a\tb", "c"]]);
    expect(parseClipboardTable('"line1\nline2"\tc')).toEqual([
      ["line1\nline2", "c"],
    ]);
  });

  it("reads a doubled quote as one literal quote", () => {
    expect(parseClipboardTable('"say ""hi"""')).toEqual([['say "hi"']]);
  });

  it("treats CRLF as one row break", () => {
    // Windows and Excel write \r\n; counting it twice pastes a blank row.
    expect(parseClipboardTable("a\r\nb")).toEqual([["a"], ["b"]]);
  });

  it("keeps the quotes of a cell that only starts with one", () => {
    // Spreadsheets copy these cells as they are; reading the quote as an
    // opening one drops it, or takes every later row into the same cell.
    expect(parseClipboardTable('"Best" buy\tb\nc\td')).toEqual([
      ['"Best" buy', "b"],
      ["c", "d"],
    ]);
    expect(parseClipboardTable('"abc\tx\r\nrow2\ty')).toEqual([
      ['"abc', "x"],
      ["row2", "y"],
    ]);
  });

  it("has nothing to say about empty text", () => {
    expect(parseClipboardTable("")).toEqual([]);
  });
});

describe("pasteRangeEdits", () => {
  it("writes from the selection's top-left cell", () => {
    const edits = pasteRangeEdits({
      text: "X\t5",
      range: at(1, 0),
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(edits).toEqual([
      { row: ROWS[1], columnKey: "name", value: "X" },
      { row: ROWS[1], columnKey: "budget", value: 5 },
    ]);
  });

  it("lets the clipboard's shape win over the selection's", () => {
    // Pasting a 2×2 block into one selected cell writes 2×2 — what every
    // spreadsheet does.
    const edits = pasteRangeEdits({
      text: "A\t1\nB\t2",
      range: at(0, 0),
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(edits).toHaveLength(4);
    expect(edits[3]).toEqual({ row: ROWS[1], columnKey: "budget", value: 2 });
  });

  it("commits through the column's parser, exactly as typing would", () => {
    const edits = pasteRangeEdits({
      text: "42",
      range: at(0, 1),
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(edits[0]?.value).toBe(42);
  });

  it("drops cells that fall past the loaded rows", () => {
    // Three pasted rows starting at the last one: only the loaded row is
    // written. A paste must never invent a row the browser has not got.
    const edits = pasteRangeEdits({
      text: "A\nB\nC",
      range: at(2, 0),
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(edits).toHaveLength(1);
    expect(edits[0]?.row).toBe(ROWS[2]);
  });

  it("drops cells that fall past the rendered columns", () => {
    const edits = pasteRangeEdits({
      text: "A\t1\tEXTRA",
      range: at(0, 0),
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(edits).toHaveLength(2);
  });

  it("skips a column that is not editable — a paste is still an edit", () => {
    const columns: ColumnModel<Row>[] = [
      { key: "name", header: "Name" },
      { key: "budget", header: "Budget", editable: true },
    ];
    const edits = pasteRangeEdits({
      text: "X\t5",
      range: at(0, 0),
      rows: ROWS,
      columns,
    });
    expect(edits).toEqual([{ row: ROWS[0], columnKey: "budget", value: "5" }]);
  });

  it("respects a per-row editable predicate", () => {
    const columns: ColumnModel<Row>[] = [
      { key: "name", header: "Name", editable: (row) => row.id !== "2" },
    ];
    const edits = pasteRangeEdits({
      text: "A\nB",
      range: at(0, 0),
      rows: ROWS,
      columns,
    });
    expect(edits).toEqual([{ row: ROWS[0], columnKey: "name", value: "A" }]);
  });

  it("offsets by where the page starts", () => {
    const edits = pasteRangeEdits({
      text: "Z",
      range: at(5, 0),
      rows: [ROWS[2]!],
      columns: COLUMNS,
      firstRowIndex: 5,
    });
    expect(edits).toEqual([{ row: ROWS[2], columnKey: "name", value: "Z" }]);
  });

  it("produces nothing from empty text", () => {
    expect(
      pasteRangeEdits({
        text: "",
        range: at(0, 0),
        rows: ROWS,
        columns: COLUMNS,
      })
    ).toEqual([]);
  });
});

describe("a paste into a column with a typed editor", () => {
  interface Task {
    readonly id: string;
    readonly hours: number | null;
    readonly done: boolean;
    readonly tags: readonly string[];
  }
  const tasks: Task[] = [
    { id: "1", hours: 10, done: false, tags: [] },
    { id: "2", hours: 20, done: true, tags: ["new"] },
  ];
  const columns: ColumnModel<Task>[] = [
    { key: "hours", header: "Hours", editable: true, editor: "number" },
    { key: "done", header: "Done", editable: true, editor: "boolean" },
    {
      key: "tags",
      header: "Tags",
      editable: true,
      editor: {
        type: "multi-select",
        options: [
          { value: "new", label: "New" },
          { value: "hot", label: "Hot" },
        ],
      },
    },
  ];
  const values = (text: string, col = 0) =>
    pasteRangeEdits({ text, range: at(0, col), rows: tasks, columns }).map(
      (edit) => [edit.row.id, edit.columnKey, edit.value]
    );

  it("commits what typing the same text would", () => {
    expect(values("42\ttrue\n 7.5 \tfalse")).toEqual([
      ["1", "hours", 42],
      ["1", "done", true],
      ["2", "hours", 7.5],
      ["2", "done", false],
    ]);
  });

  it("reads the booleans a spreadsheet writes", () => {
    expect(values("TRUE\nFALSE", 1)).toEqual([
      ["1", "done", true],
      ["2", "done", false],
    ]);
  });

  it("reads several choices by value or by label", () => {
    expect(values("new, Hot\nHot", 2)).toEqual([
      ["1", "tags", ["new", "hot"]],
      ["2", "tags", ["hot"]],
    ]);
  });

  it("clears a cell for blank text and keeps it for text it cannot read", () => {
    expect(values("\nabc")).toEqual([["1", "hours", null]]);
    expect(values("maybe\n1,240", 1)).toEqual([]);
    expect(values("\ncold", 2)).toEqual([["1", "tags", []]]);
  });

  describe("with choices, days and times", () => {
    interface Shift {
      readonly id: string;
      readonly state: string;
      readonly day: string;
      readonly start: string;
      readonly hour: string;
    }
    const shifts: Shift[] = [
      { id: "1", state: "", day: "", start: "", hour: "" },
      { id: "2", state: "", day: "", start: "", hour: "" },
    ];
    const shiftColumns: ColumnModel<Shift>[] = [
      {
        key: "state",
        editable: true,
        editor: {
          type: "select",
          options: [
            { value: "a", label: "Active" },
            { value: "Active", label: "Really active" },
            { value: "off", label: "Closed" },
          ],
        },
      },
      { key: "day", editable: true, editor: "date" },
      { key: "start", editable: true, editor: "datetime" },
      { key: "hour", editable: true, editor: "time" },
    ];
    const pasted = (text: string, col: number) =>
      pasteRangeEdits({
        text,
        range: at(0, col),
        rows: shifts,
        columns: shiftColumns,
      }).map((edit) => edit.value);

    it("reads a choice by its value, then by its label", () => {
      expect(pasted("a\nClosed", 0)).toEqual(["a", "off"]);
      expect(pasted("Active", 0)).toEqual(["Active"]);
      expect(pasted("Lost", 0)).toEqual([]);
    });

    it("reads the part each date editor holds", () => {
      expect(pasted("2026-03-15\n2026-03-15 09:30", 1)).toEqual([
        "2026-03-15",
        "2026-03-15",
      ]);
      expect(pasted("2026-03-15 09:30\n2026-03-15", 2)).toEqual([
        "2026-03-15T09:30",
        "2026-03-15T00:00",
      ]);
      expect(pasted("09:30:00\n2026-03-15T09:30", 3)).toEqual([
        "09:30",
        "09:30",
      ]);
    });

    it("keeps the seconds and the zone a stored time carries", () => {
      expect(pasted("2026-03-15T09:30:05.000Z", 2)).toEqual([
        "2026-03-15T09:30:05.000Z",
      ]);
    });

    it("keeps the cell for text that is no date or time", () => {
      expect(pasted("hello\n2026-02-31", 1)).toEqual([]);
      expect(pasted("09:30\n2026-03-15 25:00", 2)).toEqual([]);
      expect(pasted("9:30 PM\n2026-03-15", 3)).toEqual([]);
      expect(pasted("09:30 PM", 3)).toEqual([]);
    });
  });
});

describe("cellPasteHandler", () => {
  it("sends every cell through the ordinary edit channel", () => {
    // The point of the default: wiring editing wires pasting.
    const onCellEdit = vi.fn();
    const handler = cellPasteHandler<Row>({ onCellEdit });
    handler?.([
      { row: ROWS[0]!, columnKey: "name", value: "A" },
      { row: ROWS[1]!, columnKey: "budget", value: 5 },
    ]);
    expect(onCellEdit).toHaveBeenCalledTimes(2);
    expect(onCellEdit).toHaveBeenLastCalledWith(ROWS[1], "budget", 5);
  });

  it("propagates rejected inline saves and observes earlier work if a later cell throws", async () => {
    const error = new Error("Save refused");
    const edits = [
      { row: ROWS[0]!, columnKey: "name", value: "A" },
      { row: ROWS[1]!, columnKey: "name", value: "B" },
    ];
    const rejected = cellPasteHandler<Row>({
      onCellEdit: () => Promise.reject(error),
    })!;
    await expect(rejected(edits)).rejects.toBe(error);
    const mixed = cellPasteHandler<Row>({
      onCellEdit: (_row, _key, value) => {
        if (value === "B") throw error;
        return Promise.reject(error);
      },
    })!;
    expect(() => mixed(edits)).toThrow(error);
    await Promise.resolve();
  });

  it("hands the batch whole to a host that asked for it", () => {
    const onCellPaste = vi.fn();
    const onCellEdit = vi.fn();
    const handler = cellPasteHandler<Row>({ onCellPaste, onCellEdit });
    handler?.([{ row: ROWS[0]!, columnKey: "name", value: "A" }]);
    expect(onCellPaste).toHaveBeenCalledOnce();
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it("leaves Ctrl/Cmd+V to the browser when the table takes no edits", () => {
    expect(cellPasteHandler<Row>({})).toBeUndefined();
  });
});

describe("pasted text and the column's editor", () => {
  const paste = (editor: ColumnModel<Row>["editor"], text: string) =>
    pasteRangeEdits({
      text,
      range: at(0, 0),
      rows: ROWS,
      columns: [{ key: "budget", editable: true, editor }],
    }).map((edit) => edit.value);

  it("commits the type the editor would", () => {
    expect(paste("number", "42")).toEqual([42]);
    expect(paste("boolean", "false")).toEqual([false]);
    expect(paste("text", "42")).toEqual(["42"]);
    expect(paste("date", "2026-01-05")).toEqual(["2026-01-05"]);
    expect(paste({ type: "multi-select", options: ["a"] }, "a")).toEqual([
      ["a"],
    ]);
  });

  it("reads a spreadsheet's capital booleans", () => {
    expect(paste("boolean", "TRUE\nFALSE")).toEqual([true, false]);
  });

  it("clears a cell with blank text", () => {
    expect(paste("number", "\n")).toEqual([null]);
    expect(paste("boolean", "\n")).toEqual([false]);
  });

  it("leaves a cell alone when its editor cannot hold the text", () => {
    // Read as a draft, each of these would erase the number or untick the box.
    expect(paste("number", "n/a")).toEqual([]);
    expect(paste("number", "1,200")).toEqual([]);
    expect(paste("boolean", "maybe")).toEqual([]);
  });
});
