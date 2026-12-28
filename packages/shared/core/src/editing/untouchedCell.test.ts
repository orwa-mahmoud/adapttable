import { expect, it, vi } from "vitest";

import { applyCellEditCommit, readEditableCellValue } from "./cellEditing";

interface Row {
  id: string;
  due: string | Date | null;
}

const COLUMN = { key: "due", editable: true, editor: "date" } as const;

/** What the host gets when the cell's draft is committed. */
function sent(due: Row["due"], type?: string): unknown {
  const row: Row = { id: "1", due };
  const onCellEdit = vi.fn();
  applyCellEditCommit<Row>({
    commit: {
      rowId: "1",
      columnKey: "due",
      draft: type ?? readEditableCellValue(row, COLUMN),
    },
    rows: [row],
    columns: [COLUMN],
    rowKey: (item) => item.id,
    onCellEdit,
  });
  return onCellEdit.mock.calls[0]?.[2];
}

it.each([
  ["a day and a time", "2026-03-04T09:30:00Z"],
  ["a Date", new Date(2026, 2, 4, 9, 30)],
  ["nothing", null],
])("hands back what the row holds when %s is left untouched", (_, due) => {
  expect(sent(due)).toBe(due);
});

it("sends what was typed as the editor parses it", () => {
  expect(sent("2026-03-04T09:30:00Z", "2026-03-05")).toBe("2026-03-05");
  expect(sent("2026-03-04T09:30:00Z", "")).toBe("");
});
