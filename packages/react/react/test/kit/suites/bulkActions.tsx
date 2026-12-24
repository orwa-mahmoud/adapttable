import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { BulkAction, ColumnDef } from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = Array.from({ length: 7 }, (_, index) => ({
  id: `r${index + 1}`,
  name: `Person ${index + 1}`,
}));
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];

/**
 * The shared `bulkActions.test.tsx` suite: what a kit's bulk action bar does
 * while an action runs, fails or cannot run.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function bulkActionsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    const table = (bulkActions: BulkAction[], statusBar = false): void => {
      render(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          defaults={{ limit: 5 }}
          bulkActions={bulkActions}
          statusBar={statusBar}
        />
      );
    };
    const pick = (index: number): void => {
      fireEvent.click(
        screen.getAllByRole("checkbox", { name: "Select row" })[index]!
      );
    };
    const button = (name: string): HTMLElement =>
      screen.getByRole("button", { name });
    const bar = (): Element | null =>
      document.querySelector('[data-adapttable-part="bulk-bar"]');

    describe(`bulk actions (${kit.name})`, () => {
      it("says why an action failed and keeps the rows selected for another try", async () => {
        const onClick = vi
          .fn<() => Promise<void>>()
          .mockRejectedValueOnce(new Error("No rights"))
          .mockResolvedValueOnce();
        table([{ key: "archive", label: "Archive", onClick }]);
        pick(0);
        fireEvent.click(button("Archive"));
        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent("No rights");
        expect(screen.getByText("1 selected")).toBeInTheDocument();
        expect(button("Archive")).toBeEnabled();

        fireEvent.click(button("Archive"));
        await waitFor(() => expect(bar()).toBeNull());
        expect(onClick).toHaveBeenCalledTimes(2);
      });

      it("runs one action at a time", async () => {
        let finish = (): void => undefined;
        const archive = vi.fn(
          () =>
            new Promise<void>((resolve) => {
              finish = resolve;
            })
        );
        const remove = vi.fn();
        table([
          { key: "archive", label: "Archive", onClick: archive },
          { key: "remove", label: "Remove", onClick: remove },
        ]);
        pick(0);
        fireEvent.click(button("Archive"));
        await waitFor(() => expect(button("Remove")).toBeDisabled());
        fireEvent.click(button("Remove"));
        expect(remove).not.toHaveBeenCalled();

        await act(async () => {
          finish();
          await Promise.resolve();
        });
        await waitFor(() => expect(bar()).toBeNull());
        expect(archive).toHaveBeenCalledTimes(1);
      });

      it("says why an action cannot run for these rows", () => {
        const onClick = vi.fn();
        table([
          {
            key: "rename",
            label: "Rename",
            onClick,
            disabledReason: (ids) =>
              ids.length > 1 ? "Pick one row" : undefined,
          },
        ]);
        pick(0);
        expect(button("Rename")).toBeEnabled();
        pick(1);
        expect(button("Rename")).toBeDisabled();
        expect(button("Rename")).toHaveAccessibleDescription("Pick one row");
        fireEvent.click(button("Rename"));
        expect(onClick).not.toHaveBeenCalled();
      });

      it("counts the rows picked on other pages beside a full page", async () => {
        table([{ key: "archive", label: "Archive", onClick: vi.fn() }]);
        pick(0);
        fireEvent.click(button("Next page"));
        await waitFor(() =>
          expect(screen.getByText("Person 7")).toBeInTheDocument()
        );
        fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
        await waitFor(() =>
          expect(bar()).toHaveTextContent("All 2 on this page selected")
        );
        expect(bar()).toHaveTextContent("3 selected");
      });

      it("extends a full page to every matching row", async () => {
        const onClick = vi.fn();
        table([{ key: "archive", label: "Archive", onClick }], true);
        fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
        const extend = document.querySelector<HTMLElement>(
          '[data-adapttable-part="select-all-button"]'
        );
        expect(extend).not.toBeNull();
        fireEvent.click(extend!);
        expect(bar()).toHaveTextContent(`${ROWS.length} selected`);
        expect(
          document.querySelector('[data-adapttable-part="status-bar"]')
        ).toHaveTextContent(`${ROWS.length} selected`);
        fireEvent.click(button("Archive"));
        await waitFor(() => expect(onClick).toHaveBeenCalledTimes(1));
        expect(onClick.mock.calls[0]?.[1]).toMatchObject({
          allMatching: true,
          total: ROWS.length,
        });
      });
    });
  });
}
