import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `SidePanelStatusBar.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function sidePanelStatusBarTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, Table: BareDataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "A" },
      { id: "2", name: "B" },
    ];
    const COLS: ColumnDef<Row>[] = [
      { key: "name", header: "N", accessor: (r) => r.name },
    ];

    /**
     * The docked panel and the status bar, in this kit's own components.
     *
     * Core owns the tab strip's behaviour and the strip's arithmetic; what each
     * adapter has to get right is that both render at all, render with its
     * kit's primitives, and render nothing when the host did not ask.
     */
    describe(`side panel and status bar (${kit.name})`, () => {
      const onOpenChange = vi.fn();
      const BULK = [{ key: "x", label: "X", onClick: () => undefined }];
      const table = (extra?: Record<string, unknown>) =>
        render(
          <>
            <DataTable
              data={ROWS}
              columns={COLS}
              rowKey={(r) => r.id}
              urlSync={false}
              {...extra}
            />
          </>
        );

      const panel = {
        panels: [
          { key: "one", label: "One", content: <p>panel one</p> },
          { key: "two", label: "Two", content: <p>panel two</p> },
        ],
        open: "one",
        onOpenChange,
      };

      it("renders neither without the props", () => {
        table();

        expect(
          document.querySelector('[data-adapttable-part="status-bar"]')
        ).toBeNull();
        expect(
          document.querySelector('[data-adapttable-part="side-panel"]')
        ).toBeNull();
      });

      it("shows the row count once the status bar is asked for", () => {
        table({ statusBar: true });
        const bar = document.querySelector(
          '[data-adapttable-part="status-bar"]'
        );

        expect(bar?.textContent).toContain("2");
      });

      it("docks the open panel and shows only its content", () => {
        table({ sidePanel: panel });

        expect(
          document.querySelector('[data-adapttable-part="side-panel"]')
        ).not.toBeNull();
        expect(screen.getByText("panel one")).toBeInTheDocument();
        expect(screen.queryByText("panel two")).toBeNull();
      });

      it("switches panels from the tab strip", () => {
        onOpenChange.mockClear();
        table({ sidePanel: panel });
        fireEvent.click(screen.getByRole("tab", { name: "Two" }));

        expect(onOpenChange).toHaveBeenCalledWith("two");
      });

      it("closes from the panel's own control", () => {
        onOpenChange.mockClear();
        table({ sidePanel: panel });
        fireEvent.click(
          document.querySelector('[data-adapttable-part="side-panel-close"]')!
        );

        expect(onOpenChange).toHaveBeenCalledWith(null);
      });

      it("stays closed when the host has no panel open", () => {
        table({ sidePanel: { ...panel, open: null } });

        expect(
          document.querySelector('[data-adapttable-part="side-panel"]')
        ).toBeNull();
      });

      it("leaves the table where it is while the panel opens and closes", () => {
        const tree = (open: string | null) => (
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            bulkActions={BULK}
            sidePanel={{ ...panel, open }}
          />
        );
        const { rerender } = render(tree(null));
        const box = screen.getAllByRole("checkbox", { name: "Select row" })[0]!;
        box.focus();
        expect(box).toHaveFocus();

        rerender(tree("one"));
        expect(screen.getByText("panel one")).toBeInTheDocument();
        expect(box).toHaveFocus();

        rerender(tree(null));
        expect(screen.queryByText("panel one")).toBeNull();
        expect(box).toHaveFocus();
      });

      it("docks to the start when asked, and marks the open tab", () => {
        table({ sidePanel: { ...panel, side: "start" } });
        const frame = document.querySelector(
          '[data-adapttable-part="side-panel"]'
        );

        expect(frame?.getAttribute("data-side")).toBe("start");
        expect(
          screen.getByRole("tab", { name: "One" }).getAttribute("aria-selected")
        ).toBe("true");
      });

      it("renders neither without the features", () => {
        // The shipped table, not the harness: the harness turns the props
        // into features, which is what this test must not have happen.
        render(
          <BareDataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            statusBar
          />
        );

        expect(
          document.querySelector('[data-adapttable-part="status-bar"]')
        ).toBeNull();
        expect(
          document.querySelector('[data-adapttable-part="side-panel"]')
        ).toBeNull();
      });
    });
  });
}
