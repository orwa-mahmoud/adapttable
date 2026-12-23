import { describe, expect, it } from "vitest";

import { resolveColumns } from "./columns/resolveColumns";
import { paintColumn } from "./paintText";

interface Row {
  readonly balance: number;
  readonly note: string;
}
const row: Row = { balance: -5, note: "-x" };
const [byKey, byAccessor, note] = resolveColumns<Row>([
  { key: "balance" },
  { key: "balance", accessor: (r) => r.balance },
  { key: "note" },
]);

describe("paintColumn", () => {
  it("keeps a negative number's sign in front, however the column reads it", () => {
    expect(paintColumn(byKey!, row)).toBe("\u200e-5");
    expect(paintColumn(byAccessor!, row)).toBe("\u200e-5");
  });

  it("leaves text as the row holds it", () => {
    expect(paintColumn(note!, row)).toBe("-x");
  });
});
