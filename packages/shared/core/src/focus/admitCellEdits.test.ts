/**
 * A paste and a fill pass the validators an inline commit passes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnModel } from "../contracts/columns";
import { admitCellEdits, type CellEditRules } from "./admitCellEdits";
import type { CellEdit } from "./cellEdits";
import { cellNavigationChannels } from "./cellNavigationRuntime";
import { createGridFocusController } from "./gridFocusController";

interface Row {
  id: string;
  start: number;
  end: number;
}

const ROWS: Row[] = [
  { id: "a", start: 1, end: 5 },
  { id: "b", start: 2, end: 6 },
];
const tooBig = (value: unknown) => (Number(value) > 10 ? "Too big" : undefined);
const COLUMNS: ColumnModel<Row>[] = [
  { key: "start", editable: true, editor: "number", validate: tooBig },
  { key: "end", editable: true, editor: "number" },
];
const ordered = (row: Row) =>
  row.end <= row.start ? "Ends before it starts" : undefined;
const edit = (
  row: number,
  columnKey: "start" | "end",
  value: number
): CellEdit<Row> => ({ row: ROWS[row]!, columnKey, value });
const admit = (
  edits: CellEdit<Row>[],
  rules: CellEditRules<Row> = {},
  columns = COLUMNS
) => admitCellEdits(edits, { columns, rules, getRowId: (row) => row.id });

describe("admitCellEdits", () => {
  it("leaves out the cell its column refuses, and says why", () => {
    const onValidationFail = vi.fn();
    const good = edit(1, "start", 3);
    expect(admit([edit(0, "start", 99), good], { onValidationFail })).toEqual([
      good,
    ]);
    expect(onValidationFail).toHaveBeenCalledExactlyOnceWith({
      row: ROWS[0],
      rowId: "a",
      columnKey: "start",
      value: 99,
      previousValue: 1,
      unit: "cell",
      error: "Too big",
    });
  });

  it("judges a row with all of its cells applied", () => {
    // Either cell alone would put the end before the start.
    const both = [edit(0, "start", 7), edit(0, "end", 9)];
    expect(admit(both, { validateRow: ordered })).toEqual(both);
  });

  it("drops every cell of a refused row and keeps the others", () => {
    const onValidationFail = vi.fn();
    const kept = edit(1, "end", 8);
    expect(
      admit([edit(0, "start", 7), kept], {
        validateRow: ordered,
        onValidationFail,
      })
    ).toEqual([kept]);
    expect(onValidationFail).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        rowId: "a",
        columnKey: "",
        unit: "row",
        value: { start: 7 },
        error: "Ends before it starts",
      })
    );
  });

  it("names the field a row rule points at, through applyEdit", () => {
    const onValidationFail = vi.fn();
    const applyEdit = vi.fn((row: Row, key: string, value: unknown) => ({
      ...row,
      [key]: value,
    }));
    expect(
      admit([edit(0, "end", 0)], {
        applyEdit,
        validateRow: () => ({ end: "Too early" }),
        onValidationFail,
      })
    ).toEqual([]);
    expect(applyEdit).toHaveBeenCalledWith(ROWS[0], "end", 0);
    expect(onValidationFail.mock.calls[0]?.[0]).toMatchObject({
      columnKey: "end",
      error: "Too early",
    });
  });

  it("waits for async rules", async () => {
    const columns: ColumnModel<Row>[] = [
      { ...COLUMNS[0]!, validate: (value) => Promise.resolve(tooBig(value)) },
      COLUMNS[1]!,
    ];
    const good = edit(1, "start", 3);
    await expect(
      admit(
        [edit(0, "start", 99), good],
        { validateRow: (row) => Promise.resolve(ordered(row)) },
        columns
      )
    ).resolves.toEqual([good]);
  });
});

describe("a pasted or filled gesture", () => {
  const readText = vi.fn();
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    readText.mockReset();
    vi.stubGlobal("navigator", { clipboard: { readText } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const setup = (columns = COLUMNS) => {
    const onCellEdit = vi.fn();
    const record = vi.fn();
    const options = {
      enabled: true,
      rowCount: ROWS.length,
      rows: ROWS,
      columns,
      ...cellNavigationChannels<Row>({
        rows: ROWS,
        columns,
        host: { onCellEdit },
        record,
        undo: () => 0,
        redo: () => 0,
      }),
    };
    const grid = createGridFocusController<Row>(options);
    const press = (key: string) => {
      grid.keyDown({ key, ctrlKey: true, preventDefault: vi.fn() });
    };
    const said = () => grid.getSnapshot().announcement;
    return { grid, options, onCellEdit, record, press, said };
  };

  it("writes, records and counts only what was allowed", async () => {
    const { grid, onCellEdit, record, press, said } = setup();
    grid.focusCell({ row: 0, col: 0 });
    readText.mockResolvedValue("99\n3");
    press("v");
    await settle();
    expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROWS[1], "start", 3);
    expect(record).toHaveBeenCalledExactlyOnceWith([edit(1, "start", 3)]);
    expect(said()).toBe("1 cell pasted");
  });

  it("says the paste failed when nothing was allowed", async () => {
    const { grid, onCellEdit, press, said } = setup();
    grid.focusCell({ row: 0, col: 0 });
    readText.mockResolvedValue("99");
    press("v");
    await settle();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(said()).toBe("Paste failed");
  });

  it("holds a fill to the same rules", () => {
    const { grid, onCellEdit, press, said } = setup([
      { ...COLUMNS[0]!, validate: () => "Locked" },
      COLUMNS[1]!,
    ]);
    grid.focusCell({ row: 0, col: 0 });
    grid.selectRange({ anchor: { row: 0, col: 0 }, head: { row: 1, col: 1 } });
    press("d");
    expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROWS[1], "end", 5);
    expect(said()).toBe("1 cell filled");
  });

  it("keeps a newer paste over an older one still being checked", async () => {
    const answers: ((message: undefined) => void)[] = [];
    const validate = () =>
      new Promise<undefined>((resolve) => {
        answers.push(resolve);
      });
    const { grid, onCellEdit, press } = setup([
      { ...COLUMNS[0]!, validate },
      COLUMNS[1]!,
    ]);
    grid.focusCell({ row: 0, col: 0 });
    readText.mockResolvedValue("1\n1");
    press("v");
    await settle();
    readText.mockResolvedValue("2");
    press("v");
    await settle();
    const [olderFirst, olderSecond, newer] = answers;
    newer?.(undefined);
    await settle();
    olderFirst?.(undefined);
    olderSecond?.(undefined);
    await settle();
    // The older paste still writes the cell the newer one left alone.
    expect(onCellEdit.mock.calls).toEqual([
      [ROWS[0], "start", 2],
      [ROWS[1], "start", 1],
    ]);
  });

  it("lets a newer paste land when the older one is judged first", async () => {
    const answers: ((message: undefined) => void)[] = [];
    const { grid, onCellEdit, press } = setup([
      {
        ...COLUMNS[0]!,
        validate: () =>
          new Promise<undefined>((resolve) => {
            answers.push(resolve);
          }),
      },
    ]);
    grid.focusCell({ row: 0, col: 0 });
    for (const text of ["1", "2"]) {
      readText.mockResolvedValue(text);
      press("v");
      await settle();
    }
    for (const answer of answers) {
      answer(undefined);
      await settle();
    }
    expect(onCellEdit.mock.calls.map((call) => call[2])).toEqual([1, 2]);
  });

  it("writes nothing when the grid is turned off during a check", async () => {
    let answer!: (message: undefined) => void;
    const { grid, options, onCellEdit, press } = setup([
      {
        ...COLUMNS[0]!,
        validate: () =>
          new Promise<undefined>((resolve) => {
            answer = resolve;
          }),
      },
    ]);
    grid.focusCell({ row: 0, col: 0 });
    readText.mockResolvedValue("3");
    press("v");
    await settle();
    grid.configure({ ...options, enabled: false });
    answer(undefined);
    await settle();
    expect(onCellEdit).not.toHaveBeenCalled();
  });
});
