/**
 * Covers MobileCards' trailing virtual-spacer branch (`paddingBottom > 0`).
 * The card list is handed a window with a non-zero `paddingBottom`,
 * which is only rendered in the virtualized mobile layout.
 */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import { MantineProvider } from "@mantine/core";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { cardsInWindow } from "../../react/test/kit/cardsInWindow";
import { cards } from "./cards";
import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];

// Non-zero trailing padding renders the bottom spacer div.
const FEATURES = [
  cardsInWindow(cards(), {
    rows: ROWS.map((row, index) => ({ row, index, key: row.id })),
    paddingTop: 0,
    paddingBottom: 40,
  }),
];

const adapter = createMemoryAdapter("");

function Harness() {
  const source = useFrontendData<Row>({
    data: ROWS,
    urlAdapter: adapter,
    columns,
    paginationMode: "infinite",
  });
  return (
    <MantineProvider>
      <DataTable
        source={source}
        columns={columns}
        rowKey={(r) => r.id}
        forceMobile
        virtualize
        features={FEATURES}
      />
    </MantineProvider>
  );
}

describe("MobileCards trailing virtual spacer", () => {
  it("renders a bottom spacer when paddingBottom > 0", () => {
    const { container } = render(<Harness />);
    const spacers = container.querySelectorAll("div[aria-hidden][style]");
    const hasBottomSpacer = Array.from(spacers).some(
      (el) => (el as HTMLElement).style.height === "40px"
    );
    expect(hasBottomSpacer).toBe(true);
  });
});
