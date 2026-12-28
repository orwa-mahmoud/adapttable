import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type ColumnDef,
  type QueryGroupRow,
  type TableSource,
  useServerData,
} from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  team: string;
  score: string;
}

const ADA: Row = { id: "ada", team: "Core", score: "3" };
const BEA: Row = { id: "bea", team: "Core", score: "4" };
const COLUMNS: ColumnDef<Row>[] = [
  { key: "id", header: "Name" },
  { key: "score", header: "Score", editable: true },
];

/**
 * The shared suite for groups a server answers with: their rows arrive inside
 * them, and the answer holds no other rows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverGroupsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    const mount = (group: QueryGroupRow<Row>, forceMobile = false) => {
      const onCellEdit = vi.fn();
      const archive = vi.fn<(ids: string[]) => void>();
      const bulkActions = [
        { key: "archive", label: "Archive", onClick: archive },
      ];
      const groups = [group];
      function Grouped() {
        const page = useServerData<Row>({
          rows: [],
          total: 250,
          supports: { grouping: true },
          urlSync: false,
        });
        const source: TableSource<Row> = { ...page, groups };
        return (
          <DataTable<Row>
            source={source}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            forceMobile={forceMobile}
            groupBy="team"
            bulkActions={bulkActions}
            onCellEdit={onCellEdit}
          />
        );
      }
      render(<Grouped />);
      return { onCellEdit, archive };
    };
    const part = (name: string) =>
      document.querySelector(`[data-adapttable-part="${name}"]`);
    const rowOf = (id: string) =>
      document.querySelector(`[data-row-id="${id}"]`)!;

    describe(`groups a server sends (${kit.name})`, () => {
      it.each([
        ["table", false],
        ["cards", true],
      ] as const)("draws groups that only count, on a %s", (_, phone) => {
        mount({ value: "Core", count: 250 }, phone);
        expect(part("empty")).toBeNull();
        expect(screen.getByText("Core")).toBeInTheDocument();
        expect(part("group-count")?.textContent).toContain("250");
        // Its rows are still on the server, so there is none to select.
        expect(part("group-select")).toBeNull();
      });

      it("ticks a parent by the rows inside its nested groups", async () => {
        mount({
          value: "Core",
          count: 250,
          groups: [{ value: "Active", count: 200, rows: [ADA, BEA] }],
        });
        fireEvent.click(screen.getByRole("checkbox", { name: /Core/u }));
        for (const id of ["ada", "bea"]) {
          await waitFor(() => {
            expect(rowOf(id)).toHaveAttribute("aria-selected", "true");
          });
        }
      });

      it("says nothing of missing groups while they load", () => {
        const warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
        function Loading() {
          const source = useServerData<Row>({
            rows: [],
            total: 0,
            loading: true,
            supports: { grouping: true },
            urlSync: false,
          });
          return (
            <DataTable<Row>
              source={source}
              columns={COLUMNS}
              rowKey={(row) => row.id}
              groupBy="team"
            />
          );
        }
        render(<Loading />);
        expect(
          warn.mock.calls
            .flat()
            .filter((said) => String(said).includes("groupBy"))
        ).toEqual([]);
        warn.mockRestore();
      });

      it("selects the rows inside its groups, one and all", async () => {
        const { archive } = mount({
          value: "Core",
          count: 250,
          rows: [ADA, BEA],
        });
        const pressed = async (): Promise<string[] | undefined> => {
          fireEvent.click(
            await screen.findByRole("button", { name: "Archive" })
          );
          // The action done, its rows are no longer selected.
          await waitFor(() => {
            expect(
              screen.queryByRole("button", { name: "Archive" })
            ).toBeNull();
          });
          return archive.mock.lastCall?.[0];
        };
        fireEvent.click(
          within(rowOf("bea") as HTMLElement).getByRole("checkbox")
        );
        expect(await pressed()).toEqual(["bea"]);
        fireEvent.click(
          screen.getByRole("checkbox", { name: defaultLabels.selectAll })
        );
        expect(new Set(await pressed())).toEqual(new Set(["ada", "bea"]));
      });

      it("edits a row that came inside its group", async () => {
        const { onCellEdit } = mount({
          value: "Core",
          count: 250,
          rows: [ADA, BEA],
        });
        fireEvent.doubleClick(
          rowOf("bea").querySelector(
            '[data-adapttable-part="edit-cell-activate"]'
          )!
        );
        const editor = await waitFor(() => {
          const drawn = document.querySelector(
            '[data-adapttable-part="edit-cell-editor"]'
          );
          expect(drawn).not.toBeNull();
          return drawn!;
        });
        fireEvent.change(editor, { target: { value: "9" } });
        fireEvent.keyDown(editor, { key: "Enter" });
        await waitFor(() => {
          expect(onCellEdit).toHaveBeenCalledWith(BEA, "score", "9");
        });
      });
    });
  });
}
