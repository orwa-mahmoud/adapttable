import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, useServerData } from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `serverProps.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverPropsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  const { filters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * A table served by a server source: `error` renders this kit's own
     * error state; the source's `supports` and `facetKeys` reach the query it
     * sends, and the server's `facets` reach the checklist this kit draws.
     */

    interface Row {
      id: string;
      team: string;
    }
    const ROWS: Row[] = [{ id: "1", team: "Core" }];
    const COLS: ColumnDef<Row>[] = [{ key: "team", header: "Team" }];

    type ServerOptions = Parameters<typeof useServerData<Row>>[0];

    function ServerTable({
      total,
      supports,
      facetKeys,
      facets,
      onQueryChange,
      features,
    }: {
      readonly total: number;
      readonly supports: ServerOptions["supports"];
      readonly facetKeys?: readonly string[];
      readonly facets: ServerOptions["facets"];
      readonly onQueryChange: (query: { facets?: readonly string[] }) => void;
      readonly features?: NonNullable<
        Parameters<typeof DataTable<Row>>[0]["features"]
      >;
    }) {
      const source = useServerData<Row>({
        rows: ROWS,
        total,
        urlSync: false,
        supports,
        facetKeys,
        facets,
        onQueryChange,
      });
      return (
        <DataTable<Row>
          source={source}
          columns={COLS}
          rowKey={(r) => r.id}

          forceMobile={false}
          features={features}
        />
      );
    }

    describe(`server-tier props (${kit.name})`, () => {
      it("says where the starting page size goes when the table has a source", () => {
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        function Misplaced() {
          const source = useServerData<Row>({
            rows: ROWS,
            total: 1,
            urlSync: false,
            onQueryChange: () => undefined,
          });
          return (
            <DataTable<Row>
              source={source}
              columns={COLS}
              rowKey={(r) => r.id}
              defaults={{ limit: 10 }}
            />
          );
        }
        render(<Misplaced />);
        expect(warn).toHaveBeenCalledWith(
          expect.stringContaining("pass it to the source")
        );
        warn.mockRestore();
      });

      it("pages a cursor source that has no count", async () => {
        interface Answer {
          readonly rows: Row[];
          readonly nextCursor: string | null;
        }
        const ANSWERS: Record<string, Answer> = {
          first: { rows: [{ id: "1", team: "Core" }], nextCursor: "t2" },
          t2: { rows: [{ id: "2", team: "Data" }], nextCursor: null },
        };
        const sent: (string | undefined)[] = [];
        function CursorTable() {
          const [answer, setAnswer] = useState<Answer>({
            rows: [],
            nextCursor: null,
          });
          const source = useServerData<Row>({
            rows: answer.rows,
            total: 0,
            nextCursor: answer.nextCursor,
            supports: { cursor: true },
            paginationMode: "paged",
            forceMobile: false,
            urlSync: false,
            onQueryChange: async ({ cursor }) => {
              sent.push(cursor);
              await Promise.resolve();
              setAnswer(ANSWERS[cursor ?? "first"]!);
            },
          });
          return (
            <DataTable<Row>
              source={source}
              columns={COLS}
              rowKey={(r) => r.id}

              forceMobile={false}
            />
          );
        }
        render(<CursorTable />);
        expect(await screen.findByText("Core")).toBeInTheDocument();
        // Next is open in the same draw as the rows.
        expect(
          screen.getByRole("button", { name: /next page/i })
        ).toBeEnabled();
        fireEvent.click(screen.getByRole("button", { name: /next page/i }));
        expect(await screen.findByText("Data")).toBeInTheDocument();
        expect(sent).toEqual([undefined, "t2"]);
        // The server said this is the last page.
        fireEvent.click(screen.getByRole("button", { name: /next page/i }));
        await waitFor(() => expect(sent).toEqual([undefined, "t2"]));
        fireEvent.click(screen.getByRole("button", { name: /previous page/i }));
        expect(await screen.findByText("Core")).toBeInTheDocument();
      });

      it("renders the kit's error state for a forwarded error", () => {
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}

            error={new Error("Backend unavailable")}
          />
        );
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Backend unavailable"
        );
      });

      it("sends the declared facet keys to the server", async () => {
        const seen: { facets?: readonly string[] }[] = [];
        render(
          <ServerTable
            total={1}
            supports={{ facets: true }}
            facetKeys={["team"]}
            facets={{ team: [{ value: "Core", label: "Core", count: 1 }] }}
            onQueryChange={(query) => {
              seen.push(query);
            }}
          />
        );
        await waitFor(() => expect(seen.length).toBeGreaterThan(0));
        expect(seen.at(-1)?.facets).toEqual(["team"]);
      });

      it("counts the checklist from the server's facets, not the loaded page", async () => {
        render(
          <ServerTable
            total={10}
            supports={{ facets: true }}
            facetKeys={["team"]}
            facets={{
              team: [
                { value: "Core", label: "Core", count: 7 },
                { value: "Web", label: "Web", count: 3 },
              ],
            }}
            onQueryChange={() => undefined}
            features={[
              filters([{ key: "team", type: "checklist", label: "Team" }]),
            ]}
          />
        );
        fireEvent.click(screen.getByRole("button", { name: "Filters" }));
        // A kit may mount the popover's content a tick after it opens.
        expect(
          await screen.findByRole("checkbox", { name: /Web/ })
        ).toBeInTheDocument();

        const counts = [
          ...document.querySelectorAll(
            '[data-adapttable-part="filter-checklist-count"]'
          ),
        ].map((node) => node.textContent);
        expect(counts).toEqual(["(7)", "(3)"]);

        fireEvent.keyDown(document.body, { key: "Escape" });
        await waitFor(() => {
          expect(screen.queryByRole("checkbox", { name: /Web/ })).toBeNull();
        });
      });
    });
  });
}
