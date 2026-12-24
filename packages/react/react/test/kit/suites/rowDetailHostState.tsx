import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
}

// Kept across renders, as a memoizing host or the React Compiler keeps them.
const ROWS: Row[] = [{ id: "a", name: "Ada" }];
const COLUMNS: ColumnDef<Row>[] = [{ key: "name" }];
const byId = (row: Row) => row.id;

/**
 * The shared `rowDetailHostState.test.tsx` suite: an open detail and the
 * summary row draw what the host's latest render says, though no row changed.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowDetailHostStateTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  function Host({ phone }: Readonly<{ phone: boolean }>) {
    const [word, setWord] = useState("before");
    return (
      <>
        <button onClick={() => setWord("after")}>Change the word</button>
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={byId}
          urlSync={false}
          forceMobile={phone}
          renderRowDetail={(row) => `${row.name} ${word}`}
          summaryRow={() => ({ name: `Total ${word}` })}
        />
      </>
    );
  }
  return collectConformanceTests(({ it }) => {
    it.each([false, true])(
      "an open detail and the total follow the host's own state",
      (phone) => {
        render(<Host phone={phone} />);
        fireEvent.click(screen.getByRole("button", { name: "Expand row" }));
        expect(screen.getByText("Ada before")).toBeInTheDocument();
        fireEvent.click(
          screen.getByRole("button", { name: "Change the word" })
        );
        expect(screen.getByText("Ada after")).toBeInTheDocument();
        expect(screen.getByText("Total after")).toBeInTheDocument();
      }
    );
  });
}
