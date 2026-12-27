import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { NativeTable, type Person } from "../kit/nativeKit.test-utils";
import { exportCsv } from "./export-csv";
import type { TableFeature } from "./tableFeature";
import { virtualize } from "./virtualize";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

const table = (composes: readonly TableFeature<Person>[]) => (
  <NativeTable
    rows={ROWS}
    columns={COLUMNS}
    composes={composes}
    paginationMode="paged"
  />
);

const marks = (container: HTMLElement) =>
  container
    .querySelector("[data-adapttable-notices]")
    ?.getAttribute("data-adapttable-notices");

describe("a feature that cannot run", () => {
  it("is named on the table's root with no status bar, and leaves with the feature", () => {
    const { container, rerender } = render(table([virtualize()]));
    expect(marks(container)).toBe("virtualize-paged");
    // Another feature that can run brings the same stage and says nothing.
    rerender(table([virtualize(), exportCsv()]));
    expect(marks(container)).toBe("virtualize-paged");
    rerender(table([]));
    expect(marks(container)).toBeUndefined();
  });
});
