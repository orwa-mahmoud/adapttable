/**
 * Two rows that share an id are a host mistake, and every path has to name
 * the same one: a pin, a patch, a scroll and a screen reader's row number
 * that disagree would each act on a different row.
 */
import { expect, it } from "vitest";

import { createTableEngine } from "../engine/createTableEngine";
import { desktopBodySlots } from "../layout/desktopAssembly";
import { withSourceIndices } from "../virtual/sourceIndices";
import { rowScrollTarget } from "../virtual/windowMath";
import { insertExtraRows, insertExtrasBeforeRows } from "./extraRows";
import { applyRowPatchesWithLog, updateRow } from "./patch";
import { orderedCardEntries } from "./pinnedRowChrome";
import { extraHostFillStyle, partitionPinnedRows } from "./rowPresentation";

interface Row {
  id: string;
  name: string;
}

const FIRST: Row = { id: "a", name: "First" };
const SECOND: Row = { id: "a", name: "Second" };
const ROWS: Row[] = [{ id: "z", name: "Zoe" }, FIRST, SECOND];
const getRowId = (row: Row) => row.id;

it("names the first of two rows that share an id on every path", () => {
  const pinned = partitionPinnedRows(
    ROWS,
    { top: ["a"], bottom: [] },
    getRowId
  );
  expect(pinned.top).toEqual([FIRST]);

  const [slot] = desktopBodySlots<Row, { sourceIndex: number; row: Row }>({
    pinnedTopRows: pinned.top,
    pinnedBottomRows: [],
    pinnedSummaryTop: [],
    pinnedSummaryBottom: [],
    extraRows: undefined,
    extraFill: () => undefined,
    insertExtraRows,
    insertExtrasBeforeRows,
    paddingTop: 0,
    paddingBottom: 0,
    grouping: undefined,
    entries: [],
    tree: undefined,
    getRowId,
    columnSpan: 1,
    rows: ROWS,
    wiring: (args) => args,
  });
  expect(slot?.kind === "row" && slot.wiring.sourceIndex).toBe(1);

  const windowed = withSourceIndices(
    {
      enabled: true,
      rows: [{ row: FIRST, index: 0, key: "a" }],
      paddingTop: 0,
      paddingBottom: 0,
    },
    ROWS,
    getRowId
  );
  expect(windowed.rows[0]?.sourceIndex).toBe(1);

  const [card] = orderedCardEntries(ROWS, getRowId, undefined, pinned.top, []);
  expect(card?.sourceIndex).toBe(1);

  const engine = createTableEngine<Row>({
    data: ROWS,
    columns: [{ key: "name" }],
    rowKey: getRowId,
  });
  // The first read scans and the second reads an index.
  expect([engine.rowIndex("a"), engine.rowIndex("a")]).toEqual([1, 1]);
  expect(engine.rowByKey("a")).toBe(FIRST);
  engine.dispose();

  const log = applyRowPatchesWithLog(
    ROWS,
    [updateRow<Row>("a", { name: "Patched" })],
    getRowId
  );
  expect(log.events.map((event) => event.index)).toEqual([1]);

  expect(
    rowScrollTarget(
      SECOND,
      getRowId,
      { virtualization: { enabled: true, rows: [] }, rows: ROWS },
      { virtualization: { enabled: false, indices: [] }, keys: [] }
    )
  ).toEqual({ window: "flat", index: 1 });

  expect(
    extraHostFillStyle(
      "note",
      [{ key: "note", kind: "fullWidth", beforeRowId: "a" }],
      ROWS,
      getRowId,
      (row) => ({ backgroundColor: row.name })
    )
  ).toEqual({ backgroundColor: "First" });
});
