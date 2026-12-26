import { describe, expect, it, vi } from "vitest";

import { rowPositions } from "./rowPositions";

interface Row {
  id: string;
}

const rowsOf = (...ids: string[]): Row[] => ids.map((id) => ({ id }));
const getRowId = (row: Row) => row.id;

describe("rowPositions", () => {
  it("answers every lookup, repeated or missing, as a scan would", () => {
    const positions = rowPositions(rowsOf("a", "b", "c"), getRowId);
    for (let read = 0; read < 3; read++) {
      expect(positions.find("c")).toBe(2);
      expect(positions.find("a")).toBe(0);
      expect(positions.find("gone")).toBeUndefined();
    }
  });

  it("keeps the first of two rows that share an id, whatever is read first", () => {
    const rows = rowsOf("a", "b", "a", "b");
    for (const order of [
      ["a", "b"],
      ["b", "a"],
      ["gone", "b", "a"],
    ]) {
      const positions = rowPositions([...rows], getRowId);
      for (const id of order) positions.find(id);
      expect(positions.find("a")).toBe(0);
      expect(positions.find("b")).toBe(1);
    }
  });

  it("scans for one row without indexing the rest", () => {
    const read = vi.fn(getRowId);
    const positions = rowPositions(rowsOf("a", "b", "c", "d"), read);
    expect(positions.find("b")).toBe(1);
    expect(positions.find("b")).toBe(1);
    // Two ids to find it, and one to see that it is still there.
    expect(read).toHaveBeenCalledTimes(3);
  });

  it("reads each id at most twice however many rows are looked up", () => {
    const rows = Array.from({ length: 200 }, (_, index) => ({
      id: String(index),
    }));
    const read = vi.fn(getRowId);
    const positions = rowPositions(rows, read);
    for (const row of rows) expect(positions.find(row.id)).toBe(Number(row.id));
    expect(read.mock.calls.length).toBeLessThanOrEqual(rows.length * 2);
  });

  it("is shared by the same rows and id reader, and by nothing else", () => {
    const rows = rowsOf("a", "b");
    const positions = rowPositions(rows, getRowId);
    expect(rowPositions(rows, getRowId)).toBe(positions);
    expect(rowPositions([...rows], getRowId)).not.toBe(positions);
    const upper = (row: Row) => row.id.toUpperCase();
    expect(rowPositions(rows, upper).find("B")).toBe(1);
  });

  it("finds rows the host moved inside the same array", () => {
    const rows = rowsOf("a", "b", "c");
    const positions = rowPositions(rows, getRowId);
    expect([positions.find("a"), positions.find("c")]).toEqual([0, 2]);
    rows.reverse();
    expect([positions.find("a"), positions.find("c")]).toEqual([2, 0]);
    rows.length = 1;
    expect([positions.find("a"), positions.find("c")]).toEqual([undefined, 0]);
  });

  it("finds a row appended to the same array", () => {
    const rows = rowsOf("a", "b");
    const positions = rowPositions(rows, getRowId);
    expect(positions.find("c")).toBeUndefined();
    rows.push({ id: "c" });
    expect(positions.find("c")).toBe(2);
  });
});
