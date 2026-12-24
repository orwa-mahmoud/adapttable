/**
 * After a new row gets its real id, a table that has not caught up yet still
 * knows which row that was.
 */
import { describe, expect, it } from "vitest";

import type { RowPatchEvent } from "../contracts/rows";
import { advanceRekeyHistory } from "./rekeyHistory";

type Event = RowPatchEvent<unknown>;
const rekey = (
  from: string,
  id: string,
  prev: unknown,
  next: unknown
): Event => ({
  type: "update",
  id,
  from,
  prev,
  next,
  index: 0,
});
const update = (id: string, prev: unknown, next: unknown): Event => ({
  type: "update",
  id,
  prev,
  next,
  index: 0,
});

const draft = { id: "tmp-1", name: "New" };
const saved = { id: "7", name: "New" };
const start = {};

describe("advanceRekeyHistory", () => {
  it("leads a new id back to the one the table started with", () => {
    const first = advanceRekeyHistory(undefined, start, [
      rekey("tmp-1", "7", draft, saved),
    ]);
    expect(first.updates.get(start)?.get("7")).toMatchObject({
      from: "tmp-1",
      prev: draft,
      next: saved,
    });

    const later = {};
    const moved = { id: "8", name: "New" };
    const second = advanceRekeyHistory(first, later, [
      rekey("7", "8", saved, moved),
    ]);
    // Each table reads from its own starting point.
    expect(second.updates.get(start)?.get("8")).toMatchObject({
      from: "tmp-1",
      prev: draft,
      next: moved,
    });
    expect(second.updates.get(start)?.has("7")).toBe(false);
    expect(second.updates.get(later)?.get("8")).toMatchObject({ from: "7" });
  });

  it("keeps the way back through an ordinary edit, and drops it with the row", () => {
    const first = advanceRekeyHistory(undefined, start, [
      rekey("tmp-1", "7", draft, saved),
    ]);
    const renamed = { id: "7", name: "Ada" };
    const edited = advanceRekeyHistory(first, {}, [
      update("7", saved, renamed),
    ]);
    expect(edited.updates.get(start)?.get("7")).toMatchObject({
      from: "tmp-1",
      next: renamed,
    });

    const removed = advanceRekeyHistory(edited, {}, [
      { type: "remove", id: "7", row: renamed, index: 0 },
    ]);
    expect(removed.updates.get(start)?.has("7") ?? false).toBe(false);
  });

  it("does no work for changes to other rows", () => {
    const first = advanceRekeyHistory(undefined, start, [
      rekey("tmp-1", "7", draft, saved),
    ]);
    const next = advanceRekeyHistory(first, {}, [
      update("2", { id: "2" }, { id: "2" }),
      { type: "insert", id: "9", row: { id: "9" }, index: 1 },
    ]);
    expect(next.updates).toBe(first.updates);
  });
});
