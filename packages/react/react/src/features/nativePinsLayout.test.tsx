import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { NativeTable, type Person } from "../kit/nativeKit.test-utils";
import {
  COLUMN_LAYOUT_LIVE_RENDER,
  type ColumnLayoutRender,
  NATIVE_PINS_LAYOUT_RENDER,
} from "./column-layout-live";
import { columnLayoutOver } from "./layoutFeatures";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [
  { key: "name", header: "Name", width: 120 },
  { key: "team", header: "Team", width: 120 },
  { key: "age", header: "Age", width: 120 },
];

/** The table's layout applied over one layout render. */
function mount(layout: ColumnLayoutRender) {
  render(
    <NativeTable
      rows={ROWS}
      columns={COLUMNS}
      defaultColumnLayout={{
        hidden: ["age"],
        order: ["team", "name", "age"],
        pinned: { team: "start" },
      }}
      composes={[columnLayoutOver(layout)]}
    />
  );
  return screen.getAllByRole("columnheader");
}

const texts = (headers: readonly HTMLElement[]) =>
  headers.map((header) => header.textContent);

describe("a column layout over a kit's own pinned columns", () => {
  it("hides and orders the columns and leaves the pins to the kit", () => {
    const headers = mount(NATIVE_PINS_LAYOUT_RENDER);
    expect(texts(headers)).toEqual(["Team", "Name"]);
    expect(headers.map(({ style }) => style.position)).not.toContain("sticky");
  });

  it("places the pins itself with the binding's own layout", () => {
    const headers = mount(COLUMN_LAYOUT_LIVE_RENDER);
    expect(texts(headers)).toEqual(["Team", "Name"]);
    expect(headers[0]?.style.position).toBe("sticky");
  });
});
