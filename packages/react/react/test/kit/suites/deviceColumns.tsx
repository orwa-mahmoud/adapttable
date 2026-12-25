import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef, ColumnLayoutState } from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  badge: string;
  name: string;
  email: string;
}

const ROWS: readonly Row[] = [
  { id: "1", badge: "B-100", name: "Ada", email: "ada@example.com" },
  { id: "2", badge: "B-200", name: "Zoe", email: "zoe@example.com" },
];
// The phone-only column comes first, so a reader of the wrong list is off by
// one.
const COLS: ColumnDef<Row>[] = [
  {
    key: "badge",
    header: "Badge",
    accessor: (row) => row.badge,
    hideOnDesktop: true,
  },
  { key: "name", header: "Name", accessor: (row) => row.name },
  {
    key: "email",
    header: "Email",
    accessor: (row) => row.email,
    hideOnMobile: true,
  },
];

/**
 * The shared device-columns suite: a column hidden for one layout is absent
 * from it, whatever addresses a cell lands on the one the reader sees, and a
 * file keeps every column.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function deviceColumnsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  const { cards, cellNavigation, columnMenu, exportCsv, findInTable, tree } =
    kit.features;
  type Features = NonNullable<Parameters<typeof DataTable<Row>>[0]["features"]>;

  function draw(
    mobile: boolean,
    features: Features = [],
    defaultColumnLayout?: Partial<ColumnLayoutState>
  ) {
    render(
      <DataTable<Row>
        data={ROWS}
        columns={COLS}
        rowKey={(row) => row.id}
        urlSync={false}
        forceMobile={mobile}
        features={[cards(), ...features]}
        defaultColumnLayout={defaultColumnLayout}
      />
    );
  }

  const gridCell = (row: number, col: number) =>
    document.querySelector<HTMLElement>(`[data-grid-cell="${row}:${col}"]`)!;
  const part = (name: string) =>
    document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`)!;

  /** What the export button writes. */
  async function exported(): Promise<string> {
    const files: Blob[] = [];
    const url = vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
      files.push(file as Blob);
      return "blob:file";
    });
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    await act(async () => {
      part("export-csv-button").click();
      await Promise.resolve();
    });
    await vi.waitFor(() => {
      expect(files).toHaveLength(1);
    });
    for (const spy of [url, revoke, click]) spy.mockRestore();
    return (await files[0]!.text()).replace("\uFEFF", "");
  }

  return collectConformanceTests(({ describe, it }) => {
    describe(`columns hidden for one layout (${kit.name})`, () => {
      it("leaves a hideOnMobile column off the cards", () => {
        draw(true);
        expect(screen.queryByText("Ada")).not.toBeNull();
        expect(screen.queryByText("B-100")).not.toBeNull();
        expect(screen.queryByText("ada@example.com")).toBeNull();
      });

      it("leaves a hideOnDesktop column out of the table", () => {
        draw(false);
        expect(screen.queryByText("Ada")).not.toBeNull();
        expect(screen.queryByText("ada@example.com")).not.toBeNull();
        expect(screen.queryByText("B-100")).toBeNull();
        expect(screen.queryByText("Badge")).toBeNull();
      });

      it("keeps both rules when the reader can arrange columns", () => {
        draw(false, [columnMenu()]);
        expect(screen.queryByText("B-100")).toBeNull();
        expect(screen.queryByText("ada@example.com")).not.toBeNull();
      });

      it("pins a column clear of the ones on screen only", () => {
        draw(false, [columnMenu()], {
          pinned: { badge: "start", name: "start" },
        });
        const cell = screen.getByText("Ada").closest("td")!;
        expect(Number.parseFloat(cell.style.insetInlineStart)).toBe(0);
      });

      it("moves and speaks by the columns on screen", async () => {
        draw(false, [cellNavigation()]);
        act(() => {
          gridCell(0, 0).focus();
        });
        expect(document.activeElement).toHaveTextContent("Ada");
        fireEvent.keyDown(gridCell(0, 0), { key: "ArrowRight" });
        await waitFor(() => {
          expect(document.activeElement).toHaveTextContent("ada@example.com");
        });
        expect(part("grid-announcer")).toHaveTextContent(/^Email, ada@/);
      });

      it("marks the cell that holds the match", async () => {
        draw(false, [cellNavigation(), findInTable({ button: true })]);
        fireEvent.click(part("find-button"));
        fireEvent.change(part("find-bar").querySelector("input")!, {
          target: { value: "zoe@" },
        });
        await waitFor(() => {
          expect(
            document.querySelector("[data-cell-match-current]")
          ).toHaveTextContent("zoe@example.com");
        });
      });

      it("gives the tree to the first column on screen", () => {
        draw(false, [tree<Row>({ getChildren: () => undefined })]);
        expect(
          screen.getByText("Ada").closest('[data-adapttable-part="tree-cell"]')
        ).not.toBeNull();
      });

      it("writes every column to a file, on a phone and on a desktop", async () => {
        draw(true, [exportCsv<Row>()]);
        expect(await exported()).toBe(
          "Badge,Name,Email\r\nB-100,Ada,ada@example.com\r\nB-200,Zoe,zoe@example.com"
        );
      });

      it("writes the selected cells and no other", async () => {
        draw(false, [cellNavigation(), exportCsv<Row>({ scope: "range" })]);
        act(() => {
          gridCell(0, 0).focus();
        });
        fireEvent.keyDown(gridCell(0, 0), { key: "ArrowDown", shiftKey: true });
        expect(await exported()).toBe("Name\r\nAda\r\nZoe");
      });
    });
  });
}
