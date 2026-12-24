import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, useFrontendData } from "@adapttable/react";
import { type FilterDef } from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/** How long an opened overlay takes to move the focus into itself. */
const OVERLAY_FOCUS_MS = 50;

/**
 * The shared `emptyUnderHeader.test.tsx` suite: what stays of the table when a
 * header filter matches no row, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function emptyUnderHeaderTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
      amount: number;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", amount: 4 },
      { id: "2", name: "Bea", amount: 6 },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name" },
      { key: "amount", header: "Amount" },
    ];
    const HINT = "Type a name";
    const DEFS: FilterDef<Row>[] = [
      { key: "name", type: "text", label: "Name", placeholder: HINT },
    ];
    const largest = (rows: readonly Row[]) => ({
      amount: String(rows.reduce((a, b) => (a.amount > b.amount ? a : b)).id),
    });

    function People({
      data = ROWS,
      cards = false,
      inHeader = true,
    }: Readonly<{ data?: Row[]; cards?: boolean; inHeader?: boolean }>) {
      return (
        <DataTable<Row>
          data={data}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={cards}
          summaryRow={largest}
          features={
            inHeader ? [filters<Row>(DEFS), headerFilters()] : [filters(DEFS)]
          }
        />
      );
    }
    const NONE: Row[] = [];
    let sent: unknown;

    /** A table whose host asks a server: no rows while an answer is awaited. */
    function Asked({ answer }: Readonly<{ answer: Row[] | undefined }>) {
      const source = useFrontendData<Row>({
        data: answer ?? NONE,
        isLoading: answer === undefined,
        columns: COLUMNS,
        getRowId: (row) => row.id,
        urlSync: false,
      });
      sent = source.extra.name;
      return (
        <DataTable<Row>
          source={source}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          skeletonRows={3}
          summaryRow={largest}
          features={[filters<Row>(DEFS), headerFilters()]}
        />
      );
    }
    const parts = (name: string) =>
      document.querySelectorAll<HTMLElement>(
        `[data-adapttable-part="${name}"]`
      );
    const type = (field: HTMLElement, value: string) => {
      fireEvent.change(field, { target: { value } });
    };
    /** Open the name filter and put the focus in its field. */
    const openField = async () => {
      fireEvent.click(parts("filter-header-trigger")[0]!);
      const field = await screen.findByPlaceholderText(HINT);
      await act(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, OVERLAY_FOCUS_MS);
          })
      );
      act(() => field.focus());
      return field;
    };

    describe(`a header filter that matches no row (${kit.name})`, () => {
      it("keeps the header, the field and the focus while the rows go and come back", async () => {
        render(<People />);
        await screen.findByText("Ada");
        const thead = parts("thead")[0]!;
        const field = await openField();

        type(field, "zzz");
        await waitFor(() => expect(parts("empty")).toHaveLength(1));
        expect(screen.queryByText("Ada")).toBeNull();
        expect(parts("empty-clear")).toHaveLength(1);
        expect(parts("thead")[0]).toBe(thead);
        expect(screen.getByPlaceholderText(HINT)).toBe(field);
        expect(field).toBeInTheDocument();
        expect(field).toHaveFocus();

        type(field, "Ada");
        await screen.findByText("Ada");
        expect(parts("empty")).toHaveLength(0);
        expect(parts("thead")[0]).toBe(thead);
        expect(screen.getByPlaceholderText(HINT)).toBe(field);
        expect(field).toHaveFocus();
      });

      it("keeps the header, the field and the focus while a request is under way", async () => {
        const { rerender } = render(<Asked answer={undefined} />);
        expect(parts("loading")).toHaveLength(1);
        expect(parts("thead")).toHaveLength(0);

        rerender(<Asked answer={ROWS} />);
        await screen.findByText("Ada");
        const thead = parts("thead")[0]!;
        const field = await openField();
        const expectPlaceholderRows = () => {
          expect(parts("loading")).toHaveLength(1);
          expect(parts("loading-table")).toHaveLength(0);
          const rows = Array.from(parts("loading-row"));
          expect(rows).toHaveLength(3);
          for (const row of rows) {
            expect(parts("tbody")[0]).toContainElement(row);
            expect(row.children).toHaveLength(
              thead.querySelectorAll("th").length
            );
          }
        };
        const expectKept = () => {
          expect(parts("thead")[0]).toBe(thead);
          expect(screen.getByPlaceholderText(HINT)).toBe(field);
          expect(field).toHaveFocus();
        };

        type(field, "z");
        await waitFor(() => expect(sent).toBe("z"));
        rerender(<Asked answer={undefined} />);
        expectPlaceholderRows();
        expect(parts("empty")).toHaveLength(0);
        expectKept();

        rerender(<Asked answer={NONE} />);
        expect(parts("loading")).toHaveLength(0);
        expect(parts("loading-row")).toHaveLength(0);
        expect(parts("empty")).toHaveLength(1);
        expect(parts("empty")[0]).toBeVisible();
        expectKept();

        type(field, "");
        await waitFor(() => expect(sent).toBeUndefined());
        rerender(<Asked answer={undefined} />);
        expectPlaceholderRows();
        expectKept();

        rerender(<Asked answer={ROWS} />);
        await screen.findByText("Ada");
        expect(parts("loading")).toHaveLength(0);
        expect(parts("loading-row")).toHaveLength(0);
        expectKept();
      });

      it("brings the rows back from the empty view's own button", async () => {
        render(<People />);
        fireEvent.click(parts("filter-header-trigger")[0]!);
        type(await screen.findByPlaceholderText(HINT), "zzz");
        await waitFor(() => expect(parts("empty-clear")).toHaveLength(1));

        fireEvent.click(parts("empty-clear")[0]!);
        await screen.findByText("Ada");
        expect(parts("empty")).toHaveLength(0);
      });

      it("shows the empty view alone when the table has no rows at all", () => {
        render(<People data={[]} />);
        expect(parts("empty")).toHaveLength(1);
        expect(parts("thead")).toHaveLength(0);
      });

      it.each<[string, { inHeader?: boolean; cards?: boolean }]>([
        ["without header filters", { inHeader: false }],
        ["on cards", { cards: true }],
      ])("shows the empty view alone %s", async (_where, props) => {
        render(<People {...props} />);
        type(screen.getByRole("searchbox"), "zzz");
        await waitFor(() => expect(parts("empty")).toHaveLength(1));
        expect(parts("thead")).toHaveLength(0);
      });
    });
  });
}
