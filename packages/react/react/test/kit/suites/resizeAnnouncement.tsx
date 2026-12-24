import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { fireEvent } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `resizeAnnouncement.test.tsx` suite: a width set from the
 * keyboard is said in the table's one status region.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function resizeAnnouncementTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const part = (name: string) =>
    document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
  return collectConformanceTests(({ it }) => {
    it("says the width the arrow keys gave a column", () => {
      render(
        <DataTable
          data={[{ id: "a", name: "Alice" }]}
          columns={[{ key: "name", header: "Name" }]}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          resizableColumns
        />
      );
      fireEvent.keyDown(part("resize-handle")!, { key: "ArrowRight" });
      expect(part("table-status-announcer")).toHaveTextContent(
        /^Name is \d+ pixels wide$/
      );
    });
  });
}
