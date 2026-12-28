import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type ColumnDef,
  createMemoryAdapter,
  type PaginationMode,
  type TableQuery,
  type UrlStateAdapter,
  useServerData,
} from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { StrictMode, useMemo, useState } from "react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
}

const TOTAL = 30;
const LIMIT = 10;
const PEOPLE: readonly Row[] = Array.from({ length: TOTAL }, (_, index) => ({
  id: String(index + 1),
  name: `Person ${index + 1}`,
}));
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];

/**
 * The shared server-pagination suite: the table's `paginationMode` decides
 * between pages and load-more for a server source, as it does for `data`.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverPaginationTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    function Served({
      own,
      table,
      sent = [],
      urlAdapter,
      mobile = false,
    }: Readonly<{
      own?: PaginationMode;
      table?: PaginationMode;
      sent?: number[];
      urlAdapter?: UrlStateAdapter;
      mobile?: boolean;
    }>) {
      const [query, setQuery] = useState<Pick<TableQuery, "page" | "limit">>({
        page: 1,
        limit: LIMIT,
      });
      const rows = useMemo(
        () =>
          PEOPLE.slice(
            (query.page - 1) * query.limit,
            query.page * query.limit
          ),
        [query.page, query.limit]
      );
      const source = useServerData<Row>({
        rows,
        total: TOTAL,
        urlSync: urlAdapter !== undefined,
        urlAdapter,
        defaults: { limit: LIMIT },
        paginationMode: own,
        forceMobile: mobile,
        onQueryChange: (next) => {
          sent.push(next.page);
          setQuery({ page: next.page, limit: next.limit });
        },
      });
      return (
        <DataTable<Row>
          source={source}
          columns={COLS}
          rowKey={(row) => row.id}

          forceMobile={mobile}
          features={[kit.features.cards()]}
          paginationMode={table}
        />
      );
    }

    const loadMore = () => screen.queryByRole("button", { name: /load more/i });
    const pager = () =>
      document.querySelector('[data-adapttable-part="footer"]');

    /** The element carrying a part's public name. */
    const part = (name: string) =>
      document.querySelector(`[data-adapttable-part="${name}"]`);

    describe(`server pagination (${kit.name})`, () => {
      it("names the pager's controls by their public parts", async () => {
        render(<Served table="paged" />);
        await waitFor(() => {
          expect(pager()).not.toBeNull();
        });
        expect(
          [
            "rows-per-page",
            "pager",
            "page-prev",
            "page-number",
            "page-next",
          ].filter((name) => part(name) === null)
        ).toEqual([]);
        expect(part("pager")?.contains(part("page-next"))).toBe(true);
      });

      it("names the load-more line and its button", async () => {
        render(<Served table="infinite" />);
        await waitFor(() => {
          expect(loadMore()).not.toBeNull();
        });
        expect(part("load-more")?.contains(loadMore())).toBe(true);
        expect(
          loadMore()!.closest('[data-adapttable-part="load-more-button"]')
        ).not.toBeNull();
      });

      it("loads more under the rows when the table asks for it", async () => {
        render(<Served table="infinite" />);
        await waitFor(() => {
          expect(loadMore()).not.toBeNull();
        });
        expect(pager()).toBeNull();

        fireEvent.click(loadMore()!);
        await waitFor(() => {
          expect(screen.queryByText("Person 11")).not.toBeNull();
        });
        expect(screen.queryByText("Person 1")).not.toBeNull();
      });

      it("keeps the mode a source was given itself", async () => {
        render(<Served own="paged" table="infinite" />);
        await waitFor(() => {
          expect(screen.queryByText("Person 1")).not.toBeNull();
        });
        expect(pager()).not.toBeNull();
        expect(loadMore()).toBeNull();
      });

      it("follows the table when its mode changes", async () => {
        const view = render(<Served table="infinite" />);
        await waitFor(() => {
          expect(loadMore()).not.toBeNull();
        });
        view.rerender(<Served table="paged" />);
        expect(pager()).not.toBeNull();
        expect(loadMore()).toBeNull();
        view.rerender(<Served />);
        expect(pager()).not.toBeNull();
      });

      it("sends one first query, for the mode the table asked for", async () => {
        const sent: number[] = [];
        render(
          <Served
            table="infinite"
            sent={sent}
            urlAdapter={createMemoryAdapter("page=3")}
          />
        );
        await waitFor(() => {
          expect(screen.queryByText("Person 1")).not.toBeNull();
        });
        expect(sent).toEqual([1]);
      });

      it("starts from the first page when pages turn into load-more", async () => {
        const sent: number[] = [];
        const urlAdapter = createMemoryAdapter("page=3");
        const view = render(<Served sent={sent} urlAdapter={urlAdapter} />);
        await waitFor(() => {
          expect(screen.queryByText("Person 21")).not.toBeNull();
        });
        view.rerender(<Served sent={sent} urlAdapter={urlAdapter} mobile />);
        await waitFor(() => {
          expect(screen.queryByText("Person 1")).not.toBeNull();
        });
        expect(loadMore()).not.toBeNull();
        expect(sent).toEqual([3, 1]);
      });

      it("reaches the source in strict mode", async () => {
        render(
          <StrictMode>
            <Served table="infinite" />
          </StrictMode>
        );
        await waitFor(() => {
          expect(loadMore()).not.toBeNull();
        });
      });
    });
  });
}
