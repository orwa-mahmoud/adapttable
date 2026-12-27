import { describe, expect, it } from "vitest";

import { parseRowPatchFrame, rowPatchUpdater } from "./parse";

interface Row {
  id: string;
  name: string;
}

/**
 * The wire format is the table's own patch shape as JSON. What matters here
 * is what happens to a frame that is NOT that: a malformed frame must be
 * dropped, never applied, because applying half of one can empty a table.
 */
describe("parseRowPatchFrame", () => {
  it("reads a rekey frame, and drops one with no usable id or changes", () => {
    expect(
      parseRowPatchFrame(
        JSON.stringify([
          { type: "rekey", id: "a", changes: { id: "a2" } },
          { type: "rekey", id: "", changes: { id: "x" } },
          { type: "rekey", id: "b" },
        ])
      )
    ).toEqual([{ type: "rekey", id: "a", changes: { id: "a2" } }]);
  });

  it("reads a single patch and an array of them alike", () => {
    expect(parseRowPatchFrame<Row>('{"type":"remove","id":"a"}')).toEqual([
      { type: "remove", id: "a" },
    ]);
    expect(
      parseRowPatchFrame<Row>(
        '[{"type":"remove","id":"a"},{"type":"remove","id":"b"}]'
      )
    ).toHaveLength(2);
  });

  it("carries each patch kind through with its fields", () => {
    const frame = JSON.stringify([
      { type: "insert", row: { id: "a", name: "Ada" }, at: 2 },
      { type: "update", id: "b", changes: { name: "Bo" } },
      { type: "upsert", row: { id: "c", name: "Cara" } },
      { type: "remove", id: "d" },
    ]);
    expect(parseRowPatchFrame<Row>(frame)).toEqual([
      { type: "insert", row: { id: "a", name: "Ada" }, at: 2 },
      { type: "update", id: "b", changes: { name: "Bo" } },
      { type: "upsert", row: { id: "c", name: "Cara" } },
      { type: "remove", id: "d" },
    ]);
  });

  it("takes a numeric id as a string, the way rowKey would", () => {
    expect(parseRowPatchFrame<Row>('{"type":"remove","id":7}')).toEqual([
      { type: "remove", id: "7" },
    ]);
  });

  it("drops a frame that is not JSON rather than throwing", () => {
    // Throwing here would take the connection down over one bad frame.
    expect(parseRowPatchFrame<Row>("not json at all")).toEqual([]);
    expect(parseRowPatchFrame<Row>("")).toEqual([]);
  });

  it("drops entries that could not be applied safely", () => {
    const frame = JSON.stringify([
      { type: "remove" }, // no id — would mean "remove what?"
      { type: "update", id: "a" }, // no changes
      { type: "insert", row: "Ada" }, // a row is an object
      { type: "explode", id: "a" }, // not a patch kind
      "just a string",
      null,
      { type: "remove", id: "" }, // an empty id is not an id
      { type: "remove", id: "keep" },
    ]);
    expect(parseRowPatchFrame<Row>(frame)).toEqual([
      { type: "remove", id: "keep" },
    ]);
  });

  it("leaves `at` off an insert that did not name a position", () => {
    expect(
      parseRowPatchFrame<Row>(
        '{"type":"insert","row":{"id":"a","name":"Ada"},"at":"end"}'
      )
    ).toEqual([
      { type: "insert", row: { id: "a", name: "Ada" }, at: undefined },
    ]);
  });
});

describe("rowPatchUpdater", () => {
  const byId = (row: Row) => row.id;
  const updaterFor = (...patches: object[]) =>
    rowPatchUpdater<Row>(
      parseRowPatchFrame<Row>(JSON.stringify(patches)),
      byId
    );

  it("applies a frame to the rows it is given, and leaves them as they were", () => {
    const rows: Row[] = [
      { id: "a", name: "Ada" },
      { id: "b", name: "Bo" },
    ];
    const update = updaterFor(
      { type: "remove", id: "a" },
      { type: "insert", row: { id: "c", name: "Cara" } }
    );
    expect(update(rows)).toEqual([
      { id: "b", name: "Bo" },
      { id: "c", name: "Cara" },
    ]);
    expect(rows.map(byId)).toEqual(["a", "b"]);
  });

  it("follows a row the server renamed for the rest of the frame", () => {
    const update = updaterFor(
      { type: "update", id: "draft", changes: { id: "7" } },
      { type: "update", id: "7", changes: { name: "Ada" } }
    );
    expect(update([{ id: "draft", name: "" }])).toEqual([
      { id: "7", name: "Ada" },
    ]);
  });
});
